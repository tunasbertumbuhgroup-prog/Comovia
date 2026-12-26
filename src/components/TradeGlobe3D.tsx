import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { TRADE_HUBS, TradeMap2DFallback, type TradeHub } from './TradeMap2DFallback';

interface Props {
  activeHubId?: string;
  onSelectHub?: (hub: TradeHub) => void;
}

const GLOBE_RADIUS = 2.05;

function latLonToVec3(lat: number, lon: number, radius: number, out: THREE.Vector3): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  out.set(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
  return out;
}

function createProceduralWorldTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Deep ocean slate-navy base
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  oceanGrad.addColorStop(0, '#0D1729');
  oceanGrad.addColorStop(0.5, '#0B1322');
  oceanGrad.addColorStop(1, '#09101C');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Fine graticule lines
  ctx.strokeStyle = 'rgba(197, 162, 93, 0.14)';
  ctx.lineWidth = 1;
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = ((90 - lat) / 180) * canvas.height;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
  for (let lon = -180; lon <= 180; lon += 30) {
    const x = ((lon + 180) / 360) * canvas.width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }

  // Stylized geometric continents using equirectangular coordinates
  const continents: Array<Array<[number, number]>> = [
    // North America
    [[70, -162], [71, -110], [60, -68], [46, -62], [30, -82], [18, -88], [10, -84], [20, -104], [36, -122], [58, -138]],
    // South America
    [[11, -74], [4, -52], [-8, -36], [-23, -43], [-38, -58], [-54, -70], [-42, -74], [-18, -72], [-4, -81]],
    // Europe
    [[70, -8], [71, 30], [56, 40], [42, 30], [36, -8], [48, -6], [58, -5]],
    // Africa
    [[35, -6], [32, 32], [12, 50], [-4, 41], [-26, 34], [-34, 19], [-18, 12], [5, -6], [18, -16]],
    // Asia
    [[72, 32], [74, 108], [66, 170], [46, 142], [32, 122], [18, 108], [8, 102], [22, 88], [8, 76], [24, 60], [30, 34], [42, 28]],
    // Japan
    [[44, 142], [36, 140], [31, 131], [35, 134]],
    // Indonesia archipelago
    [[-5, 96], [2, 118], [0, 128], [-6, 138], [-9, 124], [-8, 114], [-7, 105]],
    // Australia
    [[-12, 130], [-14, 146], [-28, 154], [-38, 146], [-34, 116], [-20, 114]],
    // Greenland
    [[82, -55], [81, -20], [66, -34], [61, -48], [72, -56]],
  ];

  const drawPoly = (pts: Array<[number, number]>) => {
    ctx.beginPath();
    pts.forEach(([lat, lon], idx) => {
      const x = ((lon + 180) / 360) * canvas.width;
      const y = ((90 - lat) / 180) * canvas.height;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
  };

  continents.forEach((poly, idx) => {
    drawPoly(poly);
    // Subtle highlight for Indonesia archipelago
    ctx.fillStyle = idx === 6 ? '#312334' : '#1B2A44';
    ctx.fill();
    ctx.strokeStyle = idx === 6 ? 'rgba(218, 192, 136, 0.85)' : 'rgba(197, 162, 93, 0.38)';
    ctx.lineWidth = idx === 6 ? 2 : 1.25;
    ctx.stroke();
  });

  // Subtle stippled trade density dots
  ctx.fillStyle = 'rgba(218, 192, 136, 0.16)';
  for (let i = 0; i < 120; i++) {
    const x = ((i * 89) % 1024);
    const y = 60 + ((i * 53) % 390);
    ctx.fillRect(x, y, 2, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export const TradeGlobe3D: React.FC<Props> = ({ activeHubId }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [fallbackActive, setFallbackActive] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setFallbackActive(true);
      return;
    }

    // Detect software WebGL strictly for rendering cost tuning
    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!gl) {
        setFallbackActive(true);
        return;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      setFallbackActive(true);
      return;
    }

    let width = Math.max(container.clientWidth, 320);
    let height = Math.max(container.clientHeight, 320);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1220);

    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 60);
    camera.position.set(0, 0.15, width < 520 ? 9.2 : 8.35);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackActive(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = false;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallbackActive(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // Procedural RoomEnvironment for metallic champagne-gold reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Warm/cool studio lighting rig
    const keyLight = new THREE.DirectionalLight(0xffe4b8, 2.0);
    keyLight.position.set(5, 4, 6);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0x6d8ec4, 0x0b0f19, 0.85);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0xdac088, 1.35);
    rimLight.position.set(-5, -1, -4);
    scene.add(rimLight);

    // Composite sculptural globe assembly
    const globeGroup = new THREE.Group();
    // Frame Indonesia / Muria & trade corridors cleanly above bottom legend bar
    globeGroup.position.y = 0.22;
    globeGroup.rotation.y = -3.32;
    globeGroup.rotation.x = 0.08;
    scene.add(globeGroup);

    const worldTex = createProceduralWorldTexture();
    worldTex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

    // 1. Primary body: Earth sphere (high roughness keeps navy ocean deep & crisp)
    const earthGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 48, 36);
    const earthMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: worldTex,
      roughness: 0.9,
      metalness: 0.08,
      envMapIntensity: 0.25,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    globeGroup.add(earthMesh);

    // 2. Secondary architectural orbital meridian rings (brushed champagne gold)
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xc5a25d,
      metalness: 0.88,
      roughness: 0.26,
    });
    const outerRingGeo = new THREE.TorusGeometry(GLOBE_RADIUS + 0.36, 0.012, 12, 96);
    const outerRing = new THREE.Mesh(outerRingGeo, goldMat);
    outerRing.rotation.x = Math.PI / 2 - 0.18;
    globeGroup.add(outerRing);

    const inclinedRingGeo = new THREE.TorusGeometry(GLOBE_RADIUS + 0.24, 0.009, 10, 96);
    const inclinedRingMat = new THREE.MeshStandardMaterial({
      color: 0xb89348,
      metalness: 0.82,
      roughness: 0.35,
      transparent: true,
      opacity: 0.7,
    });
    const inclinedRing = new THREE.Mesh(inclinedRingGeo, inclinedRingMat);
    inclinedRing.rotation.y = Math.PI / 4;
    inclinedRing.rotation.x = 0.65;
    globeGroup.add(inclinedRing);

    // 3. Subtle outer atmosphere shell
    const atmoGeo = new THREE.SphereGeometry(GLOBE_RADIUS + 0.08, 32, 24);
    const atmoMat = new THREE.MeshBasicMaterial({
      color: 0x264170,
      transparent: true,
      opacity: 0.12,
      side: THREE.BackSide,
      depthWrite: false,
    });
    globeGroup.add(new THREE.Mesh(atmoGeo, atmoMat));

    // 4. Trade hub nodes & TubeGeometry arcs from Indonesia origin
    const _vA = new THREE.Vector3();
    const _vB = new THREE.Vector3();
    const _mid = new THREE.Vector3();

    const originHub = TRADE_HUBS[0];
    const originPos = latLonToVec3(originHub.lat, originHub.lon, GLOBE_RADIUS + 0.02, new THREE.Vector3());

    // Origin beacon (composite burgundy node + gold halo ring)
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0x932a41,
      emissive: 0x7a1f33,
      emissiveIntensity: 1.4,
      roughness: 0.3,
      metalness: 0.2,
    });
    const beaconMesh = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 16), beaconMat);
    beaconMesh.position.copy(originPos);
    globeGroup.add(beaconMesh);

    const haloGeo = new THREE.RingGeometry(0.09, 0.135, 32);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xdac088,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.position.copy(originPos).multiplyScalar(1.01);
    haloMesh.lookAt(originPos.clone().multiplyScalar(2));
    globeGroup.add(haloMesh);

    const hubMat = new THREE.MeshStandardMaterial({
      color: 0xdac088,
      emissive: 0x9b7b3a,
      emissiveIntensity: 0.7,
      roughness: 0.25,
      metalness: 0.8,
    });
    const hubGeo = new THREE.SphereGeometry(0.042, 12, 12);
    const pulseGeo = new THREE.SphereGeometry(0.028, 10, 10);
    const pulseMat = new THREE.MeshBasicMaterial({ color: 0xf8f8f6 });

    interface ArcTracker {
      curve: THREE.QuadraticBezierCurve3;
      pulse: THREE.Mesh;
      phase: number;
      speed: number;
    }
    const arcTrackers: ArcTracker[] = [];
    const arcMeshes: Array<{ dispose: () => void }> = [];

    TRADE_HUBS.slice(1).forEach((hub, idx) => {
      latLonToVec3(hub.lat, hub.lon, GLOBE_RADIUS + 0.015, _vB);
      const marker = new THREE.Mesh(hubGeo, hubMat);
      marker.position.copy(_vB);
      globeGroup.add(marker);

      if (!hub.isOrigin) {
        _vA.copy(originPos);
        _mid.addVectors(_vA, _vB).multiplyScalar(0.5);
        const dist = _vA.distanceTo(_vB);
        _mid.normalize().multiplyScalar(GLOBE_RADIUS + 0.22 + dist * 0.24);

        const curve = new THREE.QuadraticBezierCurve3(_vA.clone(), _mid.clone(), _vB.clone());
        const tubeGeo = new THREE.TubeGeometry(curve, 32, activeHubId === hub.id ? 0.013 : 0.0085, 6, false);
        const tubeMat = new THREE.MeshBasicMaterial({
          color: activeHubId === hub.id ? 0xf8f8f6 : 0xc5a25d,
          transparent: true,
          opacity: activeHubId === hub.id ? 0.95 : 0.58,
        });
        const tube = new THREE.Mesh(tubeGeo, tubeMat);
        globeGroup.add(tube);
        arcMeshes.push(tubeGeo, tubeMat);

        const pulse = new THREE.Mesh(pulseGeo, pulseMat);
        globeGroup.add(pulse);
        arcTrackers.push({
          curve,
          pulse,
          phase: idx * 0.14,
          speed: 0.14 + (idx % 3) * 0.03,
        });
      }
    });

    // Subtle pointer drag to rotate globe
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let targetRotY = globeGroup.rotation.y;
    let targetRotX = globeGroup.rotation.x;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      targetRotY += dx * 0.006;
      targetRotX = THREE.MathUtils.clamp(targetRotX + dy * 0.004, -0.55, 0.72);
    };
    const onPointerUp = () => {
      isDragging = false;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      width = Math.max(container.clientWidth, 280);
      height = Math.max(container.clientHeight, 280);
      camera.aspect = width / height;
      camera.position.z = width < 520 ? 9.2 : 8.35;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    // Pre-allocated scratch vector for zero-GC animation loop
    const _pulsePos = new THREE.Vector3();
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 10);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 10);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      if (!isDragging) {
        targetRotY += dt * 0.085;
      }
      const damp = 1 - Math.exp(-6 * dt);
      globeGroup.rotation.y += (targetRotY - globeGroup.rotation.y) * damp;
      globeGroup.rotation.x += (targetRotX - globeGroup.rotation.x) * damp;
      inclinedRing.rotation.z += dt * 0.06;

      for (let i = 0; i < arcTrackers.length; i++) {
        const tracker = arcTrackers[i];
        tracker.phase = (tracker.phase + dt * tracker.speed) % 1;
        tracker.curve.getPoint(tracker.phase, _pulsePos);
        tracker.pulse.position.copy(_pulsePos);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);

      earthGeo.dispose();
      earthMat.dispose();
      worldTex.dispose();
      outerRingGeo.dispose();
      goldMat.dispose();
      inclinedRingGeo.dispose();
      inclinedRingMat.dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
      beaconMat.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      hubGeo.dispose();
      hubMat.dispose();
      pulseGeo.dispose();
      pulseMat.dispose();
      arcMeshes.forEach((m) => m.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [activeHubId]);

  if (fallbackActive) {
    return <TradeMap2DFallback activeHubId={activeHubId} />;
  }

  return (
    <div
      ref={mountRef}
      data-testid="trade-globe-3d"
      className="h-full w-full cursor-grab active:cursor-grabbing"
      aria-label="Interactive 3D global trade globe showing routes from Indonesia"
    />
  );
};
export default TradeGlobe3D;
