import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { isValidAppsScriptUrl, normalizeAppsScriptUrl } from './src/utils/appsScriptUrl';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '15mb' }));

  // Simple in-memory rate limit per IP for the AI endpoint
  const requestCounts = new Map<string, { count: number; resetAt: number }>();

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'comovia-api-gateway',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      appsScriptConfigured: isValidAppsScriptUrl(process.env.APPS_SCRIPT_GATEWAY_URL || ''),
    });
  });

  // Google Apps Script Web App Gateway proxy (SSRF-safe)
  const resolveGasTarget = (bodyUrl: unknown): { url: string; source: 'env' | 'client' } | null => {
    const envUrl = normalizeAppsScriptUrl(process.env.APPS_SCRIPT_GATEWAY_URL || '');
    if (typeof bodyUrl === 'string' && bodyUrl.trim()) {
      const normalized = normalizeAppsScriptUrl(bodyUrl);
      if (!normalized) return null;
      return { url: normalized, source: 'client' };
    }
    if (envUrl) {
      return { url: envUrl, source: 'env' };
    }
    return null;
  };

  app.get('/api/gas/status', (_req, res) => {
    const envUrl = normalizeAppsScriptUrl(process.env.APPS_SCRIPT_GATEWAY_URL || '');
    res.json({
      configured: Boolean(envUrl),
      source: envUrl ? 'env' : 'none',
    });
  });

  app.post('/api/gas/test', async (req, res) => {
    const target = resolveGasTarget(req.body?.gatewayUrl);
    if (!target) {
      res.status(400).json({
        ok: false,
        error:
          'URL Google Apps Script tidak valid. Gunakan URL produksi berformat https://script.google.com/macros/s/<DEPLOYMENT_ID>/exec',
      });
      return;
    }

    const started = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    try {
      const pingUrl = `${target.url}?action=health&orgId=ORG-TBG-COMOVIA`;
      const upstream = await fetch(pingUrl, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      const contentType = upstream.headers.get('content-type') || '';
      const rawText = await upstream.text();
      const latencyMs = Date.now() - started;

      if (contentType.includes('text/html') && /accounts\.google\.com|ServiceLogin/i.test(rawText)) {
        res.status(403).json({
          ok: false,
          code: 'GAS_ACCESS_DENIED',
          error:
            'Web App Apps Script meminta login Google. Ubah pengaturan Deploy → "Who has access" menjadi "Anyone", lalu deploy ulang dan coba lagi.',
        });
        return;
      }

      if (!upstream.ok) {
        res.status(502).json({
          ok: false,
          status: upstream.status,
          error: `Apps Script mengembalikan HTTP ${upstream.status}. Pastikan deployment aktif dan menggunakan URL /exec terbaru.`,
        });
        return;
      }

      let parsed: unknown = null;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = { raw: rawText.slice(0, 300) };
      }

      res.json({
        ok: true,
        source: target.source,
        latencyMs,
        status: upstream.status,
        data: parsed,
      });
    } catch (error) {
      const isAbort = error instanceof Error && error.name === 'AbortError';
      res.status(502).json({
        ok: false,
        error: isAbort
          ? 'Koneksi ke Google Apps Script melebihi batas waktu (10 detik).'
          : error instanceof Error
          ? error.message
          : 'Gagal menghubungi Google Apps Script.',
      });
    } finally {
      clearTimeout(timer);
    }
  });

  app.post('/api/gas/sync', async (req, res) => {
    const target = resolveGasTarget(req.body?.gatewayUrl);
    if (!target) {
      res.status(400).json({
        ok: false,
        code: 'GAS_NOT_CONFIGURED',
        error:
          'Google Apps Script Web App URL belum dikonfigurasi. Hubungkan URL /exec terlebih dahulu.',
      });
      return;
    }

    const action = typeof req.body?.action === 'string' ? req.body.action.trim() : '';
    const allowedActions = [
      'health',
      'workspace.sync',
      'rfq.create',
      'supplier.upsert',
      'approval.decide',
      'audit.append',
      'quotation.drafted',
    ];
    if (!action || !allowedActions.includes(action)) {
      res.status(400).json({
        ok: false,
        error: `Action tidak diizinkan: ${action || '(kosong)'}`,
      });
      return;
    }

    const idempotencyKey =
      typeof req.body?.idempotencyKey === 'string'
        ? req.body.idempotencyKey.slice(0, 160)
        : `${action}::${Date.now()}`;
    const sharedSecret = process.env.APPS_SCRIPT_SHARED_SECRET || '';

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const upstream = await fetch(target.url, {
        method: 'POST',
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          action,
          orgId: 'ORG-TBG-COMOVIA',
          idempotencyKey,
          sentAt: new Date().toISOString(),
          payload: req.body?.payload ?? null,
          ...(sharedSecret ? { secret: sharedSecret } : {}),
        }),
      });
      const contentType = upstream.headers.get('content-type') || '';
      const rawText = await upstream.text();

      if (contentType.includes('text/html') && /accounts\.google\.com|ServiceLogin/i.test(rawText)) {
        res.status(403).json({
          ok: false,
          code: 'GAS_ACCESS_DENIED',
          error:
            'Web App Apps Script meminta login Google. Ubah Deploy → "Who has access" menjadi "Anyone".',
        });
        return;
      }

      if (!upstream.ok) {
        res.status(502).json({
          ok: false,
          status: upstream.status,
          error: `Apps Script HTTP ${upstream.status}`,
        });
        return;
      }

      let parsed: unknown = null;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = { raw: rawText.slice(0, 300) };
      }

      res.json({
        ok: true,
        source: target.source,
        data: parsed,
      });
    } catch (error) {
      const isAbort = error instanceof Error && error.name === 'AbortError';
      res.status(502).json({
        ok: false,
        error: isAbort
          ? 'Sinkronisasi Apps Script timeout (15 detik).'
          : error instanceof Error
          ? error.message
          : 'Sinkronisasi Apps Script gagal.',
      });
    } finally {
      clearTimeout(timer);
    }
  });

  app.post('/api/agent/analyze', async (req, res) => {
    const ip = req.ip || 'local';
    const now = Date.now();
    const bucket = requestCounts.get(ip);
    if (!bucket || now > bucket.resetAt) {
      requestCounts.set(ip, { count: 1, resetAt: now + 60_000 });
    } else if (bucket.count >= 12) {
      res.status(429).json({
        error: 'Rate limit exceeded. Please wait a minute before running another analysis.',
      });
      return;
    } else {
      bucket.count += 1;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured in Settings > Secrets. Running in offline demonstration mode without simulated AI output.',
        code: 'GEMINI_KEY_MISSING',
      });
      return;
    }

    const { agentName, taskPrompt, contextRecord, language } = req.body ?? {};
    if (!agentName || typeof taskPrompt !== 'string' || !taskPrompt.trim()) {
      res.status(400).json({ error: 'agentName and taskPrompt are required.' });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: [
          `You are the ${String(agentName)} inside COMOVIA (PT. Tunas Bertumbuh Group).`,
          `Respond in clear, easy-to-understand language matching code "${String(language || 'id')}".`,
          'Strict governance rules:',
          '- Never invent prices, FX rates, shipping quotes, supplier facts, or legal/regulatory claims.',
          '- Explicitly list missing or unverified data.',
          '- Always state which human role must approve before commercial execution.',
          '- Respond with concise enterprise trade prose in JSON matching the requested schema.',
        ].join('\n'),
        input: JSON.stringify({
          task: taskPrompt.trim().slice(0, 1200),
          context: contextRecord ?? null,
        }),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              missingInformation: {
                type: 'array',
                items: { type: 'string' },
              },
              recommendedNextSteps: {
                type: 'array',
                items: { type: 'string' },
              },
              humanApprovalRequired: { type: 'string' },
              disclaimer: { type: 'string' },
            },
            required: [
              'summary',
              'missingInformation',
              'recommendedNextSteps',
              'humanApprovalRequired',
              'disclaimer',
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'Gemini returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(raw);
      res.json({
        ok: true,
        model: 'gemini-helium',
        timestamp: new Date().toISOString(),
        result: parsed,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gemini API request failed.';
      res.status(502).json({ error: message });
    }
  });

  // Multimodal multi-product catalog extraction (image / PDF / raw price-list text)
  app.post('/api/catalog/extract', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
        code: 'GEMINI_KEY_MISSING',
      });
      return;
    }

    const { mimeType, base64Data, fileName, rawText, defaultCompany, defaultCurrency } = req.body ?? {};
    const hasFile = typeof mimeType === 'string' && typeof base64Data === 'string' && base64Data.length > 0;
    const hasText = typeof rawText === 'string' && rawText.trim().length > 0;

    if (!hasFile && !hasText) {
      res.status(400).json({ error: 'Please provide either a catalog file (image/PDF) or pasted price-list text.' });
      return;
    }

    const allowedImage = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    const isPdf = mimeType === 'application/pdf';
    if (hasFile && !allowedImage.includes(mimeType) && !isPdf) {
      res.status(400).json({
        error: 'Unsupported catalog MIME type for AI extraction. Upload JPG, PNG, WebP, or PDF.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const promptText = [
        'Extract EVERY distinct product listed in this supplier catalog or price list.',
        `File name hint: ${String(fileName || 'catalog')}.`,
        defaultCompany ? `Supplier company hint: ${String(defaultCompany)}.` : '',
        defaultCurrency ? `Default currency hint: ${String(defaultCurrency)}.` : '',
        'Rules:',
        '- Group logically under supplierCompany (brand/principal company, e.g. "PT. Mayora Indah Tbk" if shown) and productCategory (e.g. "Biscuits & Wafer", "Coffee & Beverage", "Confectionery & Candy").',
        '- NEVER invent or guess missing prices! If a price is not clearly visible in the document, return supplierBasePrice: 0 and note it in confidenceNote.',
        '- Extract specifications (net weight, carton pack, Halal/BPOM if printed, shelf life, flavor, MOQ) into the specifications array.',
        '- Provide suggestedPhotoQuery: a concise clean studio product photography description (no copyrighted watermark sites).',
        hasText ? `Raw pasted catalog text:\n${String(rawText).slice(0, 8000)}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const inputContent = hasFile
        ? [
            {
              type: isPdf ? ('document' as const) : ('image' as const),
              mime_type: mimeType,
              data: base64Data,
            },
            {
              type: 'text' as const,
              text: promptText,
            },
          ]
        : promptText;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are a meticulous B2B procurement catalog parser for COMOVIA. Extract all visible SKUs accurately into strict JSON. Never invent prices or specs.',
        input: inputContent,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              detectedCompany: { type: 'string' },
              products: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    supplierCompany: { type: 'string' },
                    productCategory: { type: 'string' },
                    name: { type: 'string' },
                    summary: { type: 'string' },
                    unit: { type: 'string' },
                    moqLabel: { type: 'string' },
                    currency: { type: 'string', enum: ['IDR', 'USD'] },
                    supplierBasePrice: { type: 'number' },
                    specifications: { type: 'array', items: { type: 'string' } },
                    suggestedPhotoQuery: { type: 'string' },
                    confidenceNote: { type: 'string' },
                  },
                  required: [
                    'supplierCompany',
                    'productCategory',
                    'name',
                    'summary',
                    'unit',
                    'moqLabel',
                    'currency',
                    'supplierBasePrice',
                    'specifications',
                    'suggestedPhotoQuery',
                    'confidenceNote',
                  ],
                },
              },
            },
            required: ['detectedCompany', 'products'],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'Empty extraction response from Gemini.' });
        return;
      }

      const parsed = JSON.parse(raw);
      res.json({
        ok: true,
        model: 'gemini-helium',
        timestamp: new Date().toISOString(),
        detectedCompany: parsed.detectedCompany || defaultCompany || '',
        products: Array.isArray(parsed.products) ? parsed.products : [],
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Catalog extraction failed.';
      res.status(502).json({ error: message });
    }
  });

  // Grounded product photo reference & specification research using Google Search
  app.post('/api/catalog/research-photo', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
        code: 'GEMINI_KEY_MISSING',
      });
      return;
    }

    const { productName, supplierCompany, productCategory } = req.body ?? {};
    if (!productName || typeof productName !== 'string') {
      res.status(400).json({ error: 'productName is required.' });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        tools: [{ type: 'google_search' }],
        input: [
          `Find official product reference pages, packaging specs, and legitimate visual references for:`,
          `Product: ${productName.trim()}`,
          supplierCompany ? `Brand/Company: ${String(supplierCompany).trim()}` : '',
          productCategory ? `Category: ${String(productCategory).trim()}` : '',
          'Return a concise summary in Bahasa Indonesia of packaging details, standard net weight/carton variants (if verified), and safe guidance for sourcing or shooting Full-HD lightweight WebP catalog photos.',
        ]
          .filter(Boolean)
          .join('\n'),
      });

      const sources: Array<{ url: string; title?: string }> = [];
      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'text') {
              for (const ann of block.annotations ?? []) {
                if (ann.type === 'url_citation' && ann.url) {
                  sources.push({ url: ann.url, title: ann.title });
                }
              }
            }
          }
        }
      }

      const uniqueSources = Array.from(
        new Map(sources.map((s) => [s.url, s])).values()
      ).slice(0, 6);

      res.json({
        ok: true,
        model: 'gemini-helium',
        summary: interaction.output_text?.trim() || 'Referensi produk berhasil dicari.',
        sources: uniqueSources,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Photo reference search failed.';
      res.status(502).json({ error: message });
    }
  });

  if (!isProduction) {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: disableHmr
        ? { middlewareMode: true, hmr: false, ws: false }
        : { middlewareMode: true, ws: { server: httpServer } },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use('/src/assets', express.static(path.resolve(distDir, 'src/assets')));
    app.get('*', (_req, res) => {
      const indexHtml = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`COMOVIA server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
