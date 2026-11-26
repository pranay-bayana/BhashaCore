import React, { useEffect, useRef } from 'react';

/**
 * BhashaCore Animated 3D Neural Environment
 * 
 * Aesthetic Architecture: Quantum Low-Poly Plexus Nebula (Reference: 3D low-poly plexus design nebula)
 * Color Palette: BhashaCore Mint Lime (#B7FF72), Emerald Teal (#36D69A),
 *                Deep Space (#060907), with Radiant Luminous Cyan (#38BDF8) accents.
 * 
 * Renders an expansive quantum volumetric particle-mesh network with glowing polygonal facets,
 * interconnected nodes, deep atmospheric mist, and radiant focal centers.
 */

interface Point3D {
  x: number;
  y: number;
  z: number;
}

interface LanguageGlyph {
  char: string;
  script: string;
  name: string;
  theta: number; // orbital angle
  phi: number;   // orbital inclination
  colorRGB: string;
}

interface Photon {
  angle: number;
  speed: number;
  size: number;
  trail: number;
  color: string;
  glow: string;
}

interface OrbitalRibbon {
  radiusX: number;
  radiusY: number;
  tiltX: number;
  tiltY: number;
  tiltZ: number;
  spinSpeed: number;
  colorRGB: string;
  lineWidth: number;
  dashed?: boolean;
  photons: Photon[];
}

interface PlexusNode {
  baseX: number;
  baseY: number;
  baseZ: number;
  freqX: number;
  freqY: number;
  freqZ: number;
  ampX: number;
  ampY: number;
  ampZ: number;
  phase: number;
  colorRGB: string;
  size: number;
  isAnchor?: boolean;
}

interface Stardust {
  x: number;
  y: number;
  z: number;
  baseX: number;
  baseY: number;
  baseZ: number;
  speed: number;
  phase: number;
  size: number;
  alpha: number;
}

interface SynapticSpark {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  progress: number;
  colorRGB: string;
}

export const AnimatedNeuralBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let animationFrameId: number;
    let isDestroyed = false;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let lastTime = performance.now();
    let totalTime = 0;

    // Accessibility check: prefers-reduced-motion
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = reducedMotionQuery.matches;

    // Mouse parallax tracking with smooth spring physics
    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;
    let mouseScreenX = 0;
    let mouseScreenY = 0;

    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

    // -------------------------------------------------------------------------
    // 1. Floating 3D Multilingual Holographic Tokens (EN, HI, TE, TA, KN, ML)
    // -------------------------------------------------------------------------
    const languageGlyphs: LanguageGlyph[] = [
      { char: 'A', script: 'Plus Jakarta Sans', name: 'English', theta: 0.1, phi: 0.15, colorRGB: '255, 255, 255' },
      { char: 'अ', script: 'Noto Sans Devanagari', name: 'हिन्दी', theta: 1.15, phi: 0.38, colorRGB: '183, 255, 114' },
      { char: 'అ', script: 'Noto Sans Telugu', name: 'తెలుగు', theta: 2.18, phi: -0.28, colorRGB: '54, 214, 154' },
      { char: 'அ', script: 'Noto Sans Tamil', name: 'தமிழ்', theta: 3.25, phi: -0.35, colorRGB: '56, 189, 248' },
      { char: 'ಅ', script: 'Noto Sans Kannada', name: 'ಕನ್ನಡ', theta: 4.32, phi: 0.22, colorRGB: '183, 255, 114' },
      { char: 'അ', script: 'Noto Sans Malayalam', name: 'മലയാളം', theta: 5.38, phi: -0.42, colorRGB: '54, 214, 154' },
    ];

    // -------------------------------------------------------------------------
    // 2. Low-Poly Plexus Nebula 3D Node Constellation
    // Sprawling organic nebula cloud directly inspired by reference image
    // -------------------------------------------------------------------------
    const nodeCount = isMobile ? 60 : 110;
    const plexusNodes: PlexusNode[] = [];
    const brandColors = [
      '183, 255, 114', // BhashaCore Mint Lime #B7FF72
      '54, 214, 154',  // Emerald Teal #36D69A
      '56, 189, 248',  // Radiant Cyan #38BDF8
      '220, 255, 210', // Luminous White-Lime
    ];

    for (let i = 0; i < nodeCount; i++) {
      const type = Math.random();
      let rx = 0;
      let ry = 0;
      let rz = 0;

      if (type < 0.35) {
        // Zone A: Radiant focal core (gently below heading, framing CTAs)
        const rad = Math.pow(Math.random(), 0.65) * 280;
        const ang = Math.random() * Math.PI * 2;
        rx = Math.cos(ang) * rad;
        ry = Math.sin(ang) * rad * 0.70 + 70;
        rz = (Math.random() - 0.5) * 240;
      } else if (type < 0.65) {
        // Zone B: Rising upper-right crystalline plume (diagonal sweep like reference)
        const t = Math.random();
        rx = 100 + t * 460 + (Math.random() - 0.5) * 100;
        ry = 40 - t * 380 + (Math.random() - 0.5) * 100;
        rz = (Math.random() - 0.5) * 320;
      } else if (type < 0.85) {
        // Zone C: Left-flanking constellation wing
        const t = Math.random();
        rx = -100 - t * 440 + (Math.random() - 0.5) * 100;
        ry = 60 + t * 220 + (Math.random() - 0.5) * 100;
        rz = (Math.random() - 0.5) * 320;
      } else {
        // Zone D: Distal floating constellation stars and peripheral nodes
        const r = 360 + Math.random() * 320;
        const ang = Math.random() * Math.PI * 2;
        rx = Math.cos(ang) * r;
        ry = Math.sin(ang) * r * 0.65;
        rz = (Math.random() - 0.5) * 420;
      }

      plexusNodes.push({
        baseX: rx,
        baseY: ry,
        baseZ: rz,
        freqX: 0.0007 + Math.random() * 0.0014,
        freqY: 0.0006 + Math.random() * 0.0013,
        freqZ: 0.0005 + Math.random() * 0.0012,
        ampX: 16 + Math.random() * 24,
        ampY: 14 + Math.random() * 20,
        ampZ: 18 + Math.random() * 26,
        phase: Math.random() * Math.PI * 2,
        colorRGB: brandColors[i % brandColors.length],
        size: 1.4 + Math.random() * 2.4,
        isAnchor: i % 10 === 0,
      });
    }

    // -------------------------------------------------------------------------
    // 3. 3D Celestial Orbital Ribbons & Data Photons
    // -------------------------------------------------------------------------
    const orbitalTracks: OrbitalRibbon[] = [
      {
        // Ribbon 1: Primary BhashaCore Lime Ribbon
        radiusX: 520,
        radiusY: 410,
        tiltX: 68 * (Math.PI / 180),
        tiltY: 26 * (Math.PI / 180),
        tiltZ: 0,
        spinSpeed: 0.0017,
        colorRGB: '183, 255, 114', // #B7FF72
        lineWidth: 1.4,
        photons: [
          { angle: 0, speed: 0.0065, size: 3.8, trail: 7, color: '#FFFFFF', glow: '#B7FF72' },
          { angle: Math.PI * 0.45, speed: 0.0065, size: 3.0, trail: 5, color: '#D4FF88', glow: '#36D69A' },
          { angle: Math.PI * 0.95, speed: 0.0065, size: 3.6, trail: 7, color: '#FFFFFF', glow: '#B7FF72' },
          { angle: Math.PI * 1.5, speed: 0.0065, size: 2.8, trail: 5, color: '#B7FF72', glow: '#10B981' },
        ],
      },
      {
        // Ribbon 2: Emerald Teal Orthogonal Wave
        radiusX: 610,
        radiusY: 460,
        tiltX: 52 * (Math.PI / 180),
        tiltY: -42 * (Math.PI / 180),
        tiltZ: 30 * (Math.PI / 180),
        spinSpeed: -0.0013,
        colorRGB: '54, 214, 154', // #36D69A
        lineWidth: 1.2,
        photons: [
          { angle: Math.PI * 0.2, speed: -0.0055, size: 3.4, trail: 6, color: '#FFFFFF', glow: '#36D69A' },
          { angle: Math.PI * 0.8, speed: -0.0055, size: 2.8, trail: 5, color: '#36D69A', glow: '#B7FF72' },
          { angle: Math.PI * 1.4, speed: -0.0055, size: 3.3, trail: 6, color: '#FFFFFF', glow: '#38BDF8' },
        ],
      },
      {
        // Ribbon 3: Distal Cyan Coordinate Ring
        radiusX: 720,
        radiusY: 530,
        tiltX: 78 * (Math.PI / 180),
        tiltY: 12 * (Math.PI / 180),
        tiltZ: 44 * (Math.PI / 180),
        spinSpeed: 0.0009,
        colorRGB: '56, 189, 248', // #38BDF8
        lineWidth: 1.0,
        dashed: true,
        photons: [
          { angle: Math.PI * 0.35, speed: 0.0042, size: 3.2, trail: 6, color: '#FFFFFF', glow: '#38BDF8' },
          { angle: Math.PI * 1.1, speed: 0.0042, size: 2.6, trail: 5, color: '#38BDF8', glow: '#0284C7' },
          { angle: Math.PI * 1.75, speed: 0.0042, size: 3.0, trail: 6, color: '#FFFFFF', glow: '#B7FF72' },
        ],
      },
    ];

    // -------------------------------------------------------------------------
    // 4. Stardust Particle Nebula
    // -------------------------------------------------------------------------
    const stardustCount = isMobile ? 35 : 75;
    const stardustParticles: Stardust[] = [];

    for (let i = 0; i < stardustCount; i++) {
      const radius = 240 + Math.random() * 620;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI * 0.95;
      const bx = radius * Math.cos(phi) * Math.sin(theta);
      const by = radius * Math.sin(phi) * 0.75;
      const bz = radius * Math.cos(phi) * Math.cos(theta);

      stardustParticles.push({
        x: bx,
        y: by,
        z: bz,
        baseX: bx,
        baseY: by,
        baseZ: bz,
        speed: 0.0006 + Math.random() * 0.0014,
        phase: Math.random() * Math.PI * 2,
        size: 1.1 + Math.random() * 2.2,
        alpha: 0.25 + Math.random() * 0.50,
      });
    }

    // Dynamic synaptic sparks along plexus edges
    let activeSparks: SynapticSpark[] = [];
    let lastSparkTime = 0;

    // -------------------------------------------------------------------------
    // 3D Math & Matrix Projection Transformations
    // -------------------------------------------------------------------------
    const rotateX = (p: Point3D, angle: number): Point3D => {
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      return { x: p.x, y: p.y * cos - p.z * sin, z: p.y * sin + p.z * cos };
    };

    const rotateY = (p: Point3D, angle: number): Point3D => {
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      return { x: p.x * cos + p.z * sin, y: p.y, z: -p.x * sin + p.z * cos };
    };

    const rotateZ = (p: Point3D, angle: number): Point3D => {
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      return { x: p.x * cos - p.y * sin, y: p.x * sin + p.y * cos, z: p.z };
    };

    // -------------------------------------------------------------------------
    // Main Render Loop: 3D Low-Poly Plexus Nebula
    // -------------------------------------------------------------------------
    function renderFrame(delta: number) {
      if (!ctx) return;
      totalTime += delta;

      // Smooth mouse parallax easing
      currentMouseX += (targetMouseX - currentMouseX) * 0.05;
      currentMouseY += (targetMouseY - currentMouseY) * 0.05;

      const parallaxRotY = currentMouseX * 0.16;
      const parallaxRotX = -currentMouseY * 0.12;

      // Focal center: located gracefully behind the hero section
      const cx = width / 2;
      const cy = Math.min(height * 0.38, 380);
      const S = Math.min(1.20, Math.max(0.65, width / 1280));
      const cameraDist = 950;
      const fov = 900;
      const sphereRadius = 260 * S;
      const globeSpin = totalTime * 0.00030;

      // Clear canvas
      ctx.clearRect(0, 0, width, height);

      // =========================================================================
      // Layer 1: Volumetric Soft Atmospheric Nebula Clouds
      // Subtle, dreamy, celestial depth mist behind the plexus
      // =========================================================================
      ctx.save();
      const breathe = Math.sin(totalTime * 0.0016) * 0.10 + 1.0;

      // Soft ambient focal glow
      const coreBloomX = cx - 15 * S;
      const coreBloomY = cy + 60 * S;
      const primaryGlowRadius = 560 * breathe * S;

      const primaryNebula = ctx.createRadialGradient(
        coreBloomX,
        coreBloomY,
        25 * S,
        coreBloomX,
        coreBloomY,
        primaryGlowRadius
      );
      primaryNebula.addColorStop(0, 'rgba(183, 255, 114, 0.16)'); // Soft Mint Lime
      primaryNebula.addColorStop(0.28, 'rgba(54, 214, 154, 0.10)'); // Emerald Teal
      primaryNebula.addColorStop(0.55, 'rgba(56, 189, 248, 0.04)'); // Cyan haze
      primaryNebula.addColorStop(0.85, 'rgba(16, 185, 129, 0.015)');
      primaryNebula.addColorStop(1, 'rgba(6, 9, 7, 0)');

      ctx.fillStyle = primaryNebula;
      ctx.beginPath();
      ctx.arc(coreBloomX, coreBloomY, primaryGlowRadius, 0, Math.PI * 2);
      ctx.fill();

      // Secondary billowing cloud (upper-right plume)
      const plumeX = cx + 240 * S;
      const plumeY = cy - 100 * S;
      const plumeRadius = 420 * breathe * S;
      const plumeGrad = ctx.createRadialGradient(
        plumeX,
        plumeY,
        15,
        plumeX,
        plumeY,
        plumeRadius
      );
      plumeGrad.addColorStop(0, 'rgba(54, 214, 154, 0.10)');
      plumeGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.04)');
      plumeGrad.addColorStop(1, 'rgba(6, 9, 7, 0)');

      ctx.fillStyle = plumeGrad;
      ctx.beginPath();
      ctx.arc(plumeX, plumeY, plumeRadius, 0, Math.PI * 2);
      ctx.fill();

      // Third cloud: Left-flanking atmospheric emerald mist
      const leftCloudX = cx - 260 * S;
      const leftCloudY = cy - 30 * S;
      const leftCloudRadius = 380 * breathe * S;
      const leftCloudGrad = ctx.createRadialGradient(
        leftCloudX,
        leftCloudY,
        10,
        leftCloudX,
        leftCloudY,
        leftCloudRadius
      );
      leftCloudGrad.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
      leftCloudGrad.addColorStop(0.5, 'rgba(54, 214, 154, 0.03)');
      leftCloudGrad.addColorStop(1, 'rgba(6, 9, 7, 0)');

      ctx.fillStyle = leftCloudGrad;
      ctx.beginPath();
      ctx.arc(leftCloudX, leftCloudY, leftCloudRadius, 0, Math.PI * 2);
      ctx.fill();

      // Mouse interactive ambient spotlight
      if (!isMobile && (currentMouseX !== 0 || currentMouseY !== 0)) {
        const mouseGlow = ctx.createRadialGradient(
          mouseScreenX,
          mouseScreenY,
          5,
          mouseScreenX,
          mouseScreenY,
          260
        );
        mouseGlow.addColorStop(0, 'rgba(183, 255, 114, 0.06)');
        mouseGlow.addColorStop(0.5, 'rgba(54, 214, 154, 0.02)');
        mouseGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.fillStyle = mouseGlow;
        ctx.beginPath();
        ctx.arc(mouseScreenX, mouseScreenY, 260, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // =========================================================================
      // Layer 2: 3D Low-Poly Plexus Mesh (Polygonal Facets, Filaments & Nodes)
      // (Directly reflects reference image: interconnected triangular facets)
      // =========================================================================
      interface ProjectedNode {
        x: number;
        y: number;
        z: number;
        scale: number;
        colorRGB: string;
        size: number;
        isAnchor?: boolean;
      }

      const projectedNodes: ProjectedNode[] = [];
      const globalDriftAngle = globeSpin * 0.7;

      // Project all 3D plexus vertices to 2D screen space
      for (let i = 0; i < plexusNodes.length; i++) {
        const n = plexusNodes[i];
        const t = totalTime;

        // Individual harmonic wave drift
        const dx = Math.sin(t * n.freqX + n.phase) * n.ampX * S;
        const dy = Math.cos(t * n.freqY + n.phase) * n.ampY * S;
        const dz = Math.sin(t * n.freqZ + n.phase) * n.ampZ * S;

        let pt: Point3D = {
          x: (n.baseX + dx) * S,
          y: (n.baseY + dy) * S,
          z: (n.baseZ + dz) * S,
        };

        // Slow global 3D rotation + mouse parallax
        pt = rotateY(pt, globalDriftAngle + parallaxRotY);
        pt = rotateX(pt, 12 * (Math.PI / 180) + parallaxRotX);

        const scale = fov / (cameraDist + pt.z);
        projectedNodes.push({
          x: cx + pt.x * scale,
          y: cy + pt.y * scale,
          z: pt.z,
          scale,
          colorRGB: n.colorRGB,
          size: n.size * scale,
          isAnchor: n.isAnchor,
        });
      }

      // Maximum 3D connection distance for plexus facets & filaments
      const maxConnectDist = (isMobile ? 135 : 180) * S;
      const maxDistSq = maxConnectDist * maxConnectDist;

      // Build list of connected edges and 3D triangular facets
      const connectedNeighbors: number[][] = Array.from({ length: projectedNodes.length }, () => []);
      const edges: { i: number; j: number; distSq: number }[] = [];

      for (let i = 0; i < projectedNodes.length; i++) {
        for (let j = i + 1; j < projectedNodes.length; j++) {
          const p1 = projectedNodes[i];
          const p2 = projectedNodes[j];
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < maxDistSq) {
            edges.push({ i, j, distSq });
            connectedNeighbors[i].push(j);
            connectedNeighbors[j].push(i);
          }
        }
      }

      // 2A. Render Low-Poly Triangular Facets using source-over (crystal depth without blowout)
      ctx.save();
      let triangleCount = 0;
      const maxTriangles = isMobile ? 80 : 170;

      for (let i = 0; i < projectedNodes.length && triangleCount < maxTriangles; i++) {
        const neighbors = connectedNeighbors[i];
        for (let n1 = 0; n1 < neighbors.length && triangleCount < maxTriangles; n1++) {
          const j = neighbors[n1];
          if (j <= i) continue;

          for (let n2 = n1 + 1; n2 < neighbors.length && triangleCount < maxTriangles; n2++) {
            const k = neighbors[n2];
            if (k <= j) continue;

            const p2 = projectedNodes[j];
            const p3 = projectedNodes[k];
            const dx = p2.x - p3.x;
            const dy = p2.y - p3.y;
            const distSq23 = dx * dx + dy * dy;

            if (distSq23 < maxDistSq) {
              const p1 = projectedNodes[i];
              const avgZ = (p1.z + p2.z + p3.z) / 3;
              const depthNorm = Math.max(0.12, Math.min(1.0, (avgZ + 450) / 900));

              // Facet fill alpha: translucent crystalline shades matching reference image
              const facetAlpha = depthNorm * (0.05 + (triangleCount % 5) * 0.018);
              const colorChoices = ['54, 214, 154', '183, 255, 114', '56, 189, 248'];
              const facetColor = colorChoices[triangleCount % colorChoices.length];

              ctx.fillStyle = `rgba(${facetColor}, ${facetAlpha})`;
              ctx.beginPath();
              ctx.moveTo(p1.x, p1.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.lineTo(p3.x, p3.y);
              ctx.closePath();
              ctx.fill();

              triangleCount++;
            }
          }
        }
      }
      ctx.restore();

      // 2B. Render Luminous Plexus Filament Edges & Glowing Nodes (Additive Bloom)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Filament edge lines
      edges.forEach(({ i, j, distSq }) => {
        const p1 = projectedNodes[i];
        const p2 = projectedNodes[j];
        const distRatio = 1 - Math.sqrt(distSq) / maxConnectDist;
        const avgZ = (p1.z + p2.z) / 2;
        const depthNorm = Math.max(0.12, Math.min(1.0, (avgZ + 450) / 900));
        const lineAlpha = distRatio * depthNorm * 0.40;

        ctx.strokeStyle = `rgba(${p1.colorRGB}, ${lineAlpha})`;
        ctx.lineWidth = Math.max(0.5, 1.1 * depthNorm);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      });

      // Vertex nodes with radiant bloomed halos on prominent anchors
      projectedNodes.forEach((node) => {
        const depthNorm = Math.max(0.15, Math.min(1.0, (node.z + 450) / 900));
        const nodeAlpha = Math.min(1.0, depthNorm * 0.90);

        if (node.isAnchor) {
          const haloRadius = 14 * depthNorm * node.scale;
          const nodeHalo = ctx.createRadialGradient(node.x, node.y, 1, node.x, node.y, haloRadius);
          nodeHalo.addColorStop(0, '#FFFFFF');
          nodeHalo.addColorStop(0.35, `rgba(${node.colorRGB}, ${0.75 * depthNorm})`);
          nodeHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');

          ctx.fillStyle = nodeHalo;
          ctx.beginPath();
          ctx.arc(node.x, node.y, haloRadius, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = `rgba(${node.colorRGB}, ${nodeAlpha})`;
        ctx.beginPath();
        ctx.arc(node.x, node.y, Math.max(1.0, node.size * depthNorm), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      // =========================================================================
      // Layer 3: 3D Celestial Orbital Ribbons & Data Photons (Additive Lighter)
      // =========================================================================
      const numSegments = 96;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      orbitalTracks.forEach((track) => {
        if (!prefersReducedMotion) {
          track.tiltZ += track.spinSpeed;
        }

        const segments: { x: number; y: number; z: number }[] = [];

        for (let s = 0; s <= numSegments; s++) {
          const theta = (s / numSegments) * Math.PI * 2;
          const rx = Math.cos(theta) * track.radiusX * S;
          const ry = Math.sin(theta) * track.radiusY * S;

          let pt: Point3D = { x: rx, y: ry, z: 0 };
          pt = rotateZ(pt, track.tiltZ);
          pt = rotateX(pt, track.tiltX);
          pt = rotateY(pt, track.tiltY);
          pt = rotateY(pt, parallaxRotY);
          pt = rotateX(pt, parallaxRotX);

          const scale = fov / (cameraDist + pt.z);
          segments.push({
            x: cx + pt.x * scale,
            y: cy + pt.y * scale,
            z: pt.z,
          });
        }

        // Draw orbital track line
        ctx.lineWidth = track.lineWidth;
        if (track.dashed) {
          ctx.setLineDash([6, 10]);
        } else {
          ctx.setLineDash([]);
        }

        for (let i = 0; i < numSegments; i++) {
          const p1 = segments[i];
          const p2 = segments[i + 1];
          const avgZ = (p1.z + p2.z) / 2;
          const depthNorm = Math.max(0.12, Math.min(1.0, (avgZ + 450) / 900));
          const alpha = depthNorm * (track.dashed ? 0.32 : 0.48);

          ctx.strokeStyle = `rgba(${track.colorRGB}, ${alpha})`;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }

        // Render Photons along Track with Long Fading Comet Trails
        track.photons.forEach((photon) => {
          if (!prefersReducedMotion) {
            photon.angle += photon.speed;
          }

          const px = Math.cos(photon.angle) * track.radiusX * S;
          const py = Math.sin(photon.angle) * track.radiusY * S;

          let pt: Point3D = { x: px, y: py, z: 0 };
          pt = rotateZ(pt, track.tiltZ);
          pt = rotateX(pt, track.tiltX);
          pt = rotateY(pt, track.tiltY);
          pt = rotateY(pt, parallaxRotY);
          pt = rotateX(pt, parallaxRotX);

          const pScale = fov / (cameraDist + pt.z);
          const pX = cx + pt.x * pScale;
          const pY = cy + pt.y * pScale;
          const depthNorm = Math.max(0.22, Math.min(1.0, (pt.z + 450) / 900));

          // Draw Smooth Fading Comet Tail
          for (let t = 1; t <= photon.trail; t++) {
            const tAngle = photon.angle - t * photon.speed * 3.8;
            const tx = Math.cos(tAngle) * track.radiusX * S;
            const ty = Math.sin(tAngle) * track.radiusY * S;

            let tPt: Point3D = { x: tx, y: ty, z: 0 };
            tPt = rotateZ(tPt, track.tiltZ);
            tPt = rotateX(tPt, track.tiltX);
            tPt = rotateY(tPt, track.tiltY);
            tPt = rotateY(tPt, parallaxRotY);
            tPt = rotateX(tPt, parallaxRotX);

            const tScale = fov / (cameraDist + tPt.z);
            const tX = cx + tPt.x * tScale;
            const tY = cy + tPt.y * tScale;
            const tAlpha = (1 - t / (photon.trail + 1)) * 0.45 * depthNorm;

            ctx.fillStyle = `rgba(${track.colorRGB}, ${tAlpha})`;
            ctx.beginPath();
            ctx.arc(tX, tY, Math.max(0.8, photon.size * 0.45 * tScale), 0, Math.PI * 2);
            ctx.fill();
          }

          // Photon Luminous Radial Halo
          const haloGrad = ctx.createRadialGradient(
            pX,
            pY,
            0.5,
            pX,
            pY,
            15 * depthNorm * pScale
          );
          haloGrad.addColorStop(0, '#FFFFFF');
          haloGrad.addColorStop(0.35, photon.glow);
          haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

          ctx.fillStyle = haloGrad;
          ctx.beginPath();
          ctx.arc(pX, pY, 15 * depthNorm * pScale, 0, Math.PI * 2);
          ctx.fill();

          // Photon Core
          ctx.fillStyle = photon.color;
          ctx.beginPath();
          ctx.arc(pX, pY, Math.max(1.4, photon.size * depthNorm * pScale), 0, Math.PI * 2);
          ctx.fill();
        });
      });
      ctx.restore();

      // =========================================================================
      // Layer 4: 6 Floating 3D Multilingual Holographic Tokens (EN, HI, TE, TA, KN, ML)
      // =========================================================================
      const projectedGlyphs: { x: number; y: number; z: number; scale: number; glyph: LanguageGlyph }[] = [];

      languageGlyphs.forEach((glyph) => {
        const theta = glyph.theta + globeSpin * 1.35;
        const phi = glyph.phi;
        const rx = Math.cos(phi) * sphereRadius;
        const ry = Math.sin(phi) * sphereRadius * 0.9;

        let pt: Point3D = {
          x: rx * Math.cos(theta),
          y: ry,
          z: rx * Math.sin(theta),
        };
        pt = rotateX(pt, 18 * (Math.PI / 180) + parallaxRotX);
        pt = rotateY(pt, parallaxRotY);

        const scale = fov / (cameraDist + pt.z);
        projectedGlyphs.push({
          x: cx + pt.x * scale,
          y: cy + pt.y * scale,
          z: pt.z,
          scale,
          glyph,
        });
      });

      // Sort glyphs by depth (back to front) for natural 3D occlusion
      projectedGlyphs.sort((a, b) => a.z - b.z);

      ctx.save();
      projectedGlyphs.forEach(({ x, y, z, scale, glyph }) => {
        const depthNorm = Math.max(0.18, Math.min(1.0, (z + 320) / 640));
        const pulse = Math.sin(totalTime * 0.0032 + glyph.theta) * 0.2 + 1.0;
        const pillRadius = 14 * scale;

        // 3D Glass Bead / Capsule Glow
        const beadGrad = ctx.createRadialGradient(x, y, 1, x, y, pillRadius * 1.6);
        beadGrad.addColorStop(0, `rgba(${glyph.colorRGB}, ${0.30 * depthNorm})`);
        beadGrad.addColorStop(0.5, `rgba(${glyph.colorRGB}, ${0.10 * depthNorm})`);
        beadGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.fillStyle = beadGrad;
        ctx.beginPath();
        ctx.arc(x, y, pillRadius * 1.6, 0, Math.PI * 2);
        ctx.fill();

        // Glass Bead Border
        ctx.strokeStyle = `rgba(${glyph.colorRGB}, ${0.70 * depthNorm * pulse})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(x, y, pillRadius * pulse, 0, Math.PI * 2);
        ctx.stroke();

        // Floating Native Script Glyph
        const fontSize = Math.max(10, Math.round(15 * scale));
        ctx.font = `bold ${fontSize}px "${glyph.script}", "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = `rgba(255, 255, 255, ${0.90 * depthNorm})`;
        ctx.shadowColor = `rgba(${glyph.colorRGB}, 0.8)`;
        ctx.shadowBlur = 8 * depthNorm;
        ctx.fillText(glyph.char, x, y);
        ctx.shadowBlur = 0;

        // Subtitle tag for language name
        if (!isMobile && z > -80) {
          ctx.font = '600 8.5px "JetBrains Mono", monospace';
          ctx.fillStyle = `rgba(${glyph.colorRGB}, ${0.65 * depthNorm})`;
          ctx.fillText(glyph.name, x, y + pillRadius * 1.5 + 4);
        }
      });
      ctx.restore();

      // =========================================================================
      // Layer 5: Dynamic Synaptic Sparks along Plexus Constellations
      // =========================================================================
      if (!prefersReducedMotion) {
        if (totalTime - lastSparkTime > 1200 && projectedNodes.length > 2) {
          lastSparkTime = totalTime;
          if (edges.length > 0) {
            const edge = edges[Math.floor(Math.random() * edges.length)];
            const p1 = projectedNodes[edge.i];
            const p2 = projectedNodes[edge.j];
            activeSparks.push({
              startX: p1.x,
              startY: p1.y,
              endX: p2.x,
              endY: p2.y,
              progress: 0,
              colorRGB: p1.colorRGB,
            });
          }
        }
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      activeSparks.forEach((spark) => {
        spark.progress += 0.055;
        const sparkAlpha = Math.sin(spark.progress * Math.PI) * 0.85;
        const segCount = 5;
        let lastX = spark.startX;
        let lastY = spark.startY;

        ctx.strokeStyle = `rgba(${spark.colorRGB}, ${sparkAlpha})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(lastX, lastY);

        for (let s = 1; s <= segCount; s++) {
          const t = s / segCount;
          const targetX = spark.startX + (spark.endX - spark.startX) * t;
          const targetY = spark.startY + (spark.endY - spark.startY) * t;
          const jitter = (s < segCount) ? (Math.sin(s * 4 + totalTime) * 6 * S) : 0;

          ctx.lineTo(targetX + jitter, targetY + jitter);
        }
        ctx.stroke();
      });
      activeSparks = activeSparks.filter((s) => s.progress < 1.0);
      ctx.restore();

      // =========================================================================
      // Layer 6: Deep Stardust Particle Field (Twinkling Cosmic Micro-Points)
      // =========================================================================
      ctx.save();
      stardustParticles.forEach((particle) => {
        const t = totalTime * particle.speed + particle.phase;
        const dx = Math.sin(t) * 18 * S;
        const dy = Math.cos(t * 1.2) * 14 * S;
        const dz = Math.sin(t * 0.8) * 18 * S;

        let pt: Point3D = {
          x: particle.baseX * S + dx,
          y: particle.baseY * S + dy,
          z: particle.baseZ * S + dz,
        };
        pt = rotateY(pt, parallaxRotY);
        pt = rotateX(pt, parallaxRotX);

        const scale = fov / (cameraDist + pt.z);
        const depthNorm = Math.max(0.1, Math.min(1.0, (pt.z + 550) / 1100));
        const px = cx + pt.x * scale;
        const py = cy + pt.y * scale;

        ctx.fillStyle = `rgba(183, 255, 114, ${depthNorm * particle.alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(0.8, particle.size * scale), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // Resize Handler
    // -------------------------------------------------------------------------
    function resize() {
      if (!ctx || !canvas) return;
      const parent = canvas.parentElement;
      width = parent ? parent.clientWidth : window.innerWidth;
      height = Math.max(parent ? parent.clientHeight : 950, 950);
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.scale(dpr, dpr);

      if (prefersReducedMotion) {
        renderFrame(0);
      }
    }

    window.addEventListener('resize', resize);
    resize();

    // -------------------------------------------------------------------------
    // Mouse Interaction Handler
    // -------------------------------------------------------------------------
    const handleMouseMove = (e: MouseEvent) => {
      mouseScreenX = e.clientX;
      mouseScreenY = e.clientY;
      if (prefersReducedMotion || window.innerWidth < 768) return;
      targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    // -------------------------------------------------------------------------
    // Reduced Motion Listener
    // -------------------------------------------------------------------------
    const handleMotionChange = (e: MediaQueryListEvent) => {
      prefersReducedMotion = e.matches;
      if (prefersReducedMotion) {
        renderFrame(0);
      } else {
        lastTime = performance.now();
        animationFrameId = requestAnimationFrame(loop);
      }
    };
    reducedMotionQuery.addEventListener('change', handleMotionChange);

    // -------------------------------------------------------------------------
    // Animation Loop
    // -------------------------------------------------------------------------
    const loop = (currentTime: number) => {
      if (isDestroyed) return;

      const delta = Math.min(currentTime - lastTime, 64);
      lastTime = currentTime;

      if (!document.hidden && !prefersReducedMotion) {
        renderFrame(delta);
      }

      animationFrameId = requestAnimationFrame(loop);
    };

    // Initial render
    if (prefersReducedMotion) {
      renderFrame(0);
    } else {
      lastTime = performance.now();
      animationFrameId = requestAnimationFrame(loop);
    }

    // Cleanup
    return () => {
      isDestroyed = true;
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      reducedMotionQuery.removeEventListener('change', handleMotionChange);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="absolute top-0 left-0 right-0 h-[1150px] pointer-events-none overflow-hidden select-none z-0"
      style={{
        maskImage: 'radial-gradient(ellipse 96% 84% at 50% 36%, black 35%, rgba(0,0,0,0.7) 70%, transparent 100%)',
        WebkitMaskImage: 'radial-gradient(ellipse 96% 84% at 50% 36%, black 35%, rgba(0,0,0,0.7) 70%, transparent 100%)',
      }}
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block opacity-95 dark:opacity-100 transition-opacity duration-700"
      />
    </div>
  );
};

export default AnimatedNeuralBackground;
