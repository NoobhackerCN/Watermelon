(function () {
  'use strict';

  const { Engine, Bodies, Body, Composite, Events, Ray } = Matter;
  const TAU = Math.PI * 2;
  const CW = 520, CH = 520;
  const DROP_Y = 64, DANGER_Y = CH * 0.07;
  const DROP_COOLDOWN = 330, SAFE_TIME = 2500, GRAVITY = 1.6;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const FRUITS = [
    { name: '葡萄',   r: 13, sc: 1,   kind: 'whole', body: ['#c98cf9', '#a64df0', '#7c25d4'], glow: '#c084fc', line: '#4a1191', face: true },
    { name: '樱桃',   r: 20, sc: 3,   kind: 'whole', body: ['#ff93a8', '#ff4d6d', '#d12045'], glow: '#ff93a8', line: '#8a0f2e', face: true },
    { name: '橘子',   r: 27, sc: 6,   kind: 'whole', body: ['#ffd166', '#ff9f1c', '#f4650d'], glow: '#ffd166', line: '#b34200', face: true },
    { name: '柠檬',   r: 34, sc: 10,  kind: 'slice', skin: '#fff176', skinDark: '#f2c300', flesh: '#fffde7', glow: '#fff59d', line: '#a07c00', face: true },
    { name: '猕猴桃', r: 41, sc: 15,  kind: 'slice', skin: '#b58a63', skinDark: '#6f4f30', flesh: '#c5e8a0', glow: '#aed581', line: '#3e2a17', face: true },
    { name: '番茄',   r: 49, sc: 21,  kind: 'slice', skin: '#ff6b6b', skinDark: '#d82020', flesh: '#ffa8a8', glow: '#ff7a7a', line: '#8f1010', face: true },
    { name: '桃子',   r: 56, sc: 28,  kind: 'whole', body: ['#ffe4ef', '#ffb3d1', '#ff7fb2'], glow: '#ffb3d1', line: '#d94f8e', face: true },
    { name: '菠萝',   r: 63, sc: 36,  kind: 'slice', skin: '#d9a05b', skinDark: '#a06b1f', flesh: '#ffe066', glow: '#ffe066', line: '#7c4a12', face: true },
    { name: '椰子',   r: 70, sc: 45,  kind: 'whole', body: ['#d4a373', '#b5835a', '#8a5a3a'], glow: '#d4a373', line: '#4e3018', face: true },
    { name: '半西瓜', r: 79, sc: 55,  kind: 'slice', skin: '#58c66e', skinDark: '#27854a', flesh: '#ff6b6b', glow: '#ff8a8a', line: '#14552e', face: true },
    { name: '大西瓜', r: 90, sc: 100, kind: 'whole', body: ['#74e07f', '#3cb952', '#1d7d3a'], glow: '#7ae58a', line: '#0c4a1e', face: true },
  ];

  const TEX_R = 3.2;
  const texes = [];

  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function lighten(hex, p) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgb(' + Math.min(255, ((n >> 16) & 255) + p) + ',' + Math.min(255, ((n >> 8) & 255) + p) + ',' + Math.min(255, (n & 255) + p) + ')';
  }
  function darken(hex, p) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgb(' + Math.max(0, ((n >> 16) & 255) - p) + ',' + Math.max(0, ((n >> 8) & 255) - p) + ',' + Math.max(0, (n & 255) - p) + ')';
  }

  function paintBall(c, cx, cy, r, f, level) {
    const g = c.createRadialGradient(cx - r * 0.32, cy - r * 0.38, r * 0.08, cx, cy, r);
    g.addColorStop(0, lighten(f.body[0], 30));
    g.addColorStop(0.28, f.body[0]);
    g.addColorStop(0.58, f.body[1]);
    g.addColorStop(0.85, f.body[2]);
    g.addColorStop(1, darken(f.body[2], 10));
    c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fillStyle = g; c.fill();
    c.save();
    c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.clip();
    const br = c.createRadialGradient(cx, cy + r * 0.62, 0, cx, cy + r * 0.55, r * 0.9);
    br.addColorStop(0, 'rgba(255,255,255,0.18)');
    br.addColorStop(0.4, 'rgba(255,255,255,0.06)');
    br.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = br;
    c.beginPath(); c.ellipse(cx, cy + r * 0.5, r * 0.75, r * 0.52, 0, 0, TAU); c.fill();
    c.restore();
    c.beginPath();
    c.arc(cx, cy, r - 0.8, Math.PI * 1.06, Math.PI * 1.94);
    c.strokeStyle = 'rgba(255,255,255,0.28)';
    c.lineWidth = Math.max(1, r * 0.055);
    c.lineCap = 'round';
    c.stroke();
    paintDetail(c, cx, cy, r, f, level);
    c.beginPath(); c.arc(cx, cy, r - 0.6, 0, TAU);
    c.strokeStyle = hexA(f.line, 0.45); c.lineWidth = Math.max(1.2, r * 0.045); c.stroke();
    c.save();
    c.translate(cx - r * 0.35, cy - r * 0.42);
    c.rotate(-0.55);
    const hl = c.createRadialGradient(0, 0, 0, 0, 0, r * 0.32);
    hl.addColorStop(0, 'rgba(255,255,255,0.75)');
    hl.addColorStop(0.45, 'rgba(255,255,255,0.18)');
    hl.addColorStop(1, 'rgba(255,255,255,0)');
    c.beginPath(); c.ellipse(0, 0, r * 0.32, r * 0.17, 0, 0, TAU); c.fillStyle = hl; c.fill();
    c.translate(-r * 0.16, -r * 0.22);
    c.beginPath(); c.arc(0, 0, r * 0.085, 0, TAU);
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.fill();
    c.restore();
  }

  function paintSlice(c, cx, cy, r, f, level) {
    const sg = c.createRadialGradient(cx - r * 0.25, cy - r * 0.28, r * 0.15, cx, cy, r);
    sg.addColorStop(0, lighten(f.skin, 26));
    sg.addColorStop(0.45, f.skin);
    sg.addColorStop(1, f.skinDark);
    c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fillStyle = sg; c.fill();
    const inner = r * 0.78;
    const fg = c.createRadialGradient(cx - inner * 0.18, cy - inner * 0.2, 0, cx, cy, inner);
    fg.addColorStop(0, lighten(f.flesh, 34));
    fg.addColorStop(0.35, f.flesh);
    fg.addColorStop(0.8, darken(f.flesh, 8));
    fg.addColorStop(1, darken(f.flesh, 20));
    c.beginPath(); c.arc(cx, cy, inner, 0, TAU); c.fillStyle = fg; c.fill();
    c.beginPath(); c.arc(cx, cy, inner, 0, TAU);
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = Math.max(1, r * 0.025); c.stroke();
    paintSliceDetail(c, cx, cy, r, inner, f, level);
    c.beginPath(); c.arc(cx, cy, r - 0.6, 0, TAU);
    c.strokeStyle = hexA(f.line, 0.5); c.lineWidth = Math.max(1.2, r * 0.05); c.stroke();
    c.beginPath();
    c.arc(cx, cy, r - 0.8, Math.PI * 1.1, Math.PI * 1.9);
    c.strokeStyle = 'rgba(255,255,255,0.25)';
    c.lineWidth = Math.max(1, r * 0.05);
    c.lineCap = 'round';
    c.stroke();
    const hl = c.createRadialGradient(cx - inner * 0.3, cy - inner * 0.35, 0, cx - inner * 0.3, cy - inner * 0.35, inner * 0.42);
    hl.addColorStop(0, 'rgba(255,255,255,0.42)');
    hl.addColorStop(1, 'rgba(255,255,255,0)');
    c.beginPath(); c.arc(cx - inner * 0.3, cy - inner * 0.35, inner * 0.42, 0, TAU); c.fillStyle = hl; c.fill();
  }

  function paintDetail(c, cx, cy, r, f, level) {
    switch (level) {
      case 0:
        c.save();
        c.beginPath(); c.arc(cx, cy, r * 0.96, 0, TAU); c.clip();
        c.fillStyle = '#7c25d4';
        c.beginPath(); c.arc(cx + r * 0.58, cy + r * 0.48, r * 0.52, 0, TAU); c.fill();
        c.beginPath(); c.arc(cx - r * 0.56, cy + r * 0.52, r * 0.46, 0, TAU); c.fill();
        c.beginPath(); c.arc(cx + r * 0.02, cy + r * 0.66, r * 0.42, 0, TAU); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.14)';
        c.beginPath(); c.arc(cx + r * 0.34, cy + r * 0.3, r * 0.14, 0, TAU); c.fill();
        c.beginPath(); c.arc(cx - r * 0.3, cy + r * 0.36, r * 0.1, 0, TAU); c.fill();
        c.restore();
        c.strokeStyle = '#4a2f12'; c.lineWidth = Math.max(1, r * 0.09); c.lineCap = 'round';
        c.beginPath(); c.moveTo(cx, cy - r * 0.92);
        c.quadraticCurveTo(cx + r * 0.18, cy - r * 1.12, cx + r * 0.06, cy - r * 1.28); c.stroke();
        c.fillStyle = '#4a2f12';
        c.beginPath(); c.arc(cx + r * 0.06, cy - r * 1.28, r * 0.05, 0, TAU); c.fill();
        break;
      case 1:
        c.strokeStyle = '#5b3a1e'; c.lineWidth = Math.max(1.2, r * 0.075); c.lineCap = 'round';
        c.beginPath(); c.moveTo(cx + r * 0.02, cy - r * 0.82);
        c.quadraticCurveTo(cx + r * 0.42, cy - r * 0.98, cx + r * 0.44, cy - r * 1.3); c.stroke();
        c.save(); c.translate(cx + r * 0.46, cy - r * 1.32); c.rotate(-0.85);
        const lg = c.createLinearGradient(0, 0, 0, r * 0.14);
        lg.addColorStop(0, '#66bb6a'); lg.addColorStop(1, '#2e7d32');
        c.fillStyle = lg;
        c.beginPath(); c.ellipse(0, 0, r * 0.15, r * 0.07, 0, 0, TAU); c.fill();
        c.restore();
        break;
      case 2:
        for (let ring = 0; ring < 2; ring++) {
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * TAU + ring * 0.3;
            const d = r * (0.32 + ring * 0.26);
            c.beginPath(); c.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * 0.035, 0, TAU);
            c.fillStyle = 'rgba(150,80,10,0.12)'; c.fill();
          }
        }
        c.beginPath(); c.arc(cx, cy + r * 0.7, r * 0.07, 0, TAU);
        c.fillStyle = 'rgba(150,80,10,0.18)'; c.fill();
        c.save(); c.translate(cx + r * 0.08, cy - r * 1.0); c.rotate(0.5);
        const og = c.createLinearGradient(0, 0, 0, r * 0.14);
        og.addColorStop(0, '#43a047'); og.addColorStop(1, '#1b5e20');
        c.fillStyle = og;
        c.beginPath(); c.ellipse(0, 0, r * 0.14, r * 0.075, 0, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = Math.max(0.5, r * 0.015);
        c.beginPath(); c.moveTo(-r * 0.1, 0); c.lineTo(r * 0.12, 0); c.stroke();
        c.restore();
        break;
      case 6:
        c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = Math.max(1.2, r * 0.055); c.lineCap = 'round';
        c.beginPath();
        c.moveTo(cx - r * 0.18, cy - r * 0.82);
        c.quadraticCurveTo(cx + r * 0.16, cy - r * 0.08, cx - r * 0.08, cy + r * 0.85);
        c.stroke();
        c.save(); c.translate(cx - r * 0.02, cy - r * 0.96); c.rotate(-0.55);
        c.fillStyle = '#43a047';
        c.beginPath(); c.ellipse(0, 0, r * 0.13, r * 0.058, 0, 0, TAU); c.fill();
        c.restore();
        c.save(); c.translate(cx + r * 0.14, cy - r * 0.94); c.rotate(0.5);
        c.fillStyle = '#2e7d32';
        c.beginPath(); c.ellipse(0, 0, r * 0.11, r * 0.05, 0, 0, TAU); c.fill();
        c.restore();
        break;
      case 8:
        for (let i = 0; i < 26; i++) {
          const a = i * 0.41;
          c.strokeStyle = i % 2 ? 'rgba(70,45,25,0.35)' : 'rgba(120,85,50,0.30)';
          c.lineWidth = Math.max(0.5, r * 0.025); c.lineCap = 'round';
          c.beginPath();
          c.moveTo(cx + Math.cos(a) * r * 0.86, cy + Math.sin(a) * r * 0.86);
          c.lineTo(cx + Math.cos(a + 0.09) * r * 0.99, cy + Math.sin(a + 0.09) * r * 0.99);
          c.stroke();
        }
        for (const [dx, dy] of [[-0.2, -0.34], [0.2, -0.34], [0, -0.12]]) {
          c.beginPath(); c.arc(cx + dx * r, cy + dy * r, r * 0.085, 0, TAU);
          c.fillStyle = '#3a2410'; c.fill();
          c.beginPath(); c.arc(cx + dx * r, cy + dy * r, r * 0.04, 0, TAU);
          c.fillStyle = '#241505'; c.fill();
        }
        break;
      case 10:
        c.save(); c.beginPath(); c.arc(cx, cy, r * 0.97, 0, TAU); c.clip();
        for (let i = 0; i < 5; i++) {
          const off = (i - 2) * r * 0.42;
          c.beginPath();
          for (let t = -1; t <= 1.001; t += 0.04) {
            const y = cy + t * r;
            const x = cx + off * 1.08 + Math.sin(t * 3.2 + i * 1.7) * r * 0.07 * (1 - Math.abs(t) * 0.35);
            if (t === -1) c.moveTo(x, y); else c.lineTo(x, y);
          }
          c.strokeStyle = 'rgba(8,60,25,0.9)'; c.lineWidth = r * 0.15; c.lineCap = 'round'; c.stroke();
        }
        for (let i = 0; i < 5; i++) {
          const off = (i - 2) * r * 0.42;
          c.beginPath();
          for (let t = -1; t <= 1.001; t += 0.04) {
            const y = cy + t * r;
            const x = cx + off * 1.08 + Math.sin(t * 3.2 + i * 1.7) * r * 0.07 * (1 - Math.abs(t) * 0.35);
            if (t === -1) c.moveTo(x, y); else c.lineTo(x, y);
          }
          c.strokeStyle = 'rgba(150,255,170,0.16)'; c.lineWidth = r * 0.045; c.lineCap = 'round'; c.stroke();
        }
        c.restore();
        c.fillStyle = '#0d4a1e';
        c.beginPath(); c.ellipse(cx, cy - r * 0.95, r * 0.035, r * 0.022, 0, 0, TAU); c.fill();
        break;
    }
  }

  function paintSliceDetail(c, cx, cy, r, inner, f, level) {
    switch (level) {
      case 3:
        c.save(); c.beginPath(); c.arc(cx, cy, inner, 0, TAU); c.clip();
        c.strokeStyle = 'rgba(200,160,30,0.35)'; c.lineWidth = Math.max(0.5, r * 0.02);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          c.beginPath(); c.moveTo(cx, cy);
          c.lineTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner); c.stroke();
        }
        c.restore();
        c.fillStyle = 'rgba(255,250,200,0.5)';
        c.beginPath(); c.arc(cx, cy, inner * 0.16, 0, TAU); c.fill();
        break;
      case 4:
        c.save(); c.beginPath(); c.arc(cx, cy, inner, 0, TAU); c.clip();
        const cg = c.createRadialGradient(cx, cy, 0, cx, cy, inner);
        cg.addColorStop(0, '#e8f5e9'); cg.addColorStop(0.32, '#dcedc8'); cg.addColorStop(1, '#aed581');
        c.beginPath(); c.arc(cx, cy, inner, 0, TAU); c.fillStyle = cg; c.fill();
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * TAU;
          c.save(); c.translate(cx + Math.cos(a) * inner * 0.58, cy + Math.sin(a) * inner * 0.58); c.rotate(a);
          c.fillStyle = '#1b3a24';
          c.beginPath(); c.ellipse(0, 0, r * 0.02, r * 0.011, 0, 0, TAU); c.fill();
          c.restore();
        }
        c.restore();
        break;
      case 5:
        c.save(); c.beginPath(); c.arc(cx, cy, inner, 0, TAU); c.clip();
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU - Math.PI / 2;
          c.strokeStyle = 'rgba(190,40,40,0.28)'; c.lineWidth = Math.max(0.6, r * 0.018);
          c.beginPath(); c.moveTo(cx + Math.cos(a) * inner * 0.18, cy + Math.sin(a) * inner * 0.18);
          c.lineTo(cx + Math.cos(a) * inner * 0.92, cy + Math.sin(a) * inner * 0.92); c.stroke();
        }
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU - Math.PI / 2;
          for (let k = -1; k <= 1; k++) {
            const sa = a + k * 0.14;
            const sx = cx + Math.cos(sa) * inner * 0.55, sy = cy + Math.sin(sa) * inner * 0.55;
            c.save(); c.translate(sx, sy); c.rotate(sa);
            c.fillStyle = '#e6c200';
            c.beginPath(); c.ellipse(0, 0, r * 0.02, r * 0.013, 0, 0, TAU); c.fill();
            c.restore();
          }
        }
        c.restore();
        c.fillStyle = 'rgba(254,243,199,0.5)';
        c.beginPath(); c.arc(cx, cy, inner * 0.16, 0, TAU); c.fill();
        break;
      case 7:
        c.save(); c.beginPath(); c.arc(cx, cy, inner, 0, TAU); c.clip();
        c.strokeStyle = 'rgba(190,140,30,0.16)'; c.lineWidth = Math.max(0.5, r * 0.015);
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * TAU;
          c.beginPath(); c.moveTo(cx + Math.cos(a) * inner * 0.2, cy + Math.sin(a) * inner * 0.2);
          c.lineTo(cx + Math.cos(a) * inner * 0.96, cy + Math.sin(a) * inner * 0.96); c.stroke();
        }
        const pcg = c.createRadialGradient(cx, cy, 0, cx, cy, inner * 0.24);
        pcg.addColorStop(0, '#fff8d6'); pcg.addColorStop(0.6, '#fde68a'); pcg.addColorStop(1, 'rgba(253,230,138,0)');
        c.beginPath(); c.arc(cx, cy, inner * 0.24, 0, TAU); c.fillStyle = pcg; c.fill();
        for (let ring = 0; ring < 3; ring++) {
          const nDots = 8 + ring * 6;
          const dotDist = 0.58 + ring * 0.14;
          for (let i = 0; i < nDots; i++) {
            const a = (i / nDots) * TAU + ring * 0.35;
            const sx = cx + Math.cos(a) * inner * dotDist;
            const sy = cy + Math.sin(a) * inner * dotDist;
            c.save(); c.translate(sx, sy); c.rotate(a);
            c.fillStyle = '#7c4a12';
            c.beginPath(); c.ellipse(0, 0, r * 0.017, r * 0.011, 0, 0, TAU); c.fill();
            c.fillStyle = 'rgba(255,255,255,0.14)';
            c.beginPath(); c.ellipse(-r * 0.005, -r * 0.004, r * 0.005, r * 0.003, 0, 0, TAU); c.fill();
            c.restore();
          }
        }
        c.restore();
        break;
      case 9:
        const wg2 = c.createRadialGradient(cx, cy, r * 0.5, cx, cy, r * 0.85);
        wg2.addColorStop(0, '#f2fbe9');
        wg2.addColorStop(1, '#cdeecd');
        c.beginPath(); c.arc(cx, cy, r * 0.84, 0, TAU); c.fillStyle = wg2; c.fill();
        c.save(); c.beginPath(); c.arc(cx, cy, inner, 0, TAU); c.clip();
        const wg = c.createRadialGradient(cx, cy - inner * 0.1, 0, cx, cy, inner);
        wg.addColorStop(0, '#ff8a8a'); wg.addColorStop(0.5, '#ff5b5b');
        wg.addColorStop(0.78, '#e53434'); wg.addColorStop(1, '#c81e1e');
        c.beginPath(); c.arc(cx, cy, inner, 0, TAU); c.fillStyle = wg; c.fill();
        c.restore();
        const seeds = [[-0.28,-0.22],[0.25,-0.2],[-0.08,-0.38],[0.1,-0.35],[0,-0.25],[-0.22,0.05],[-0.35,0.2],[0.22,0.1],[0.32,0.22],[-0.06,0.3],[0.06,0.24],[-0.15,0.4],[0.2,0.36],[0,-0.08],[-0.4,-0.06],[0.4,-0.06]];
        for (const [dx, dy] of seeds) {
          c.save(); c.translate(cx + dx * inner, cy + dy * inner); c.rotate(dx * 1.5);
          c.fillStyle = '#0d2818';
          c.beginPath(); c.ellipse(0, 0, r * 0.024, r * 0.04, 0, 0, TAU); c.fill();
          c.fillStyle = 'rgba(255,255,255,0.1)';
          c.beginPath(); c.ellipse(-r * 0.006, -r * 0.01, r * 0.007, r * 0.011, 0, 0, TAU); c.fill();
          c.restore();
        }
        break;
    }
  }

  function paintFace(c, cx, cy, r, f, level) {
    if (!f.face) return;
    if (level === 10) {
      const pg = c.createRadialGradient(cx, cy, 0, cx, cy, r * 0.52);
      pg.addColorStop(0, 'rgba(238,255,240,0.9)');
      pg.addColorStop(1, 'rgba(238,255,240,0)');
      c.beginPath(); c.arc(cx, cy, r * 0.52, 0, TAU); c.fillStyle = pg; c.fill();
    }
    const er = clamp(r * 0.12, 1.9, 11.5);
    const ex = r * 0.3, ey = -r * 0.02;
    c.fillStyle = 'rgba(255,255,255,0.92)';
    c.beginPath(); c.arc(cx - ex, cy + ey - er * 0.14, er * 1.5, 0, TAU); c.fill();
    c.beginPath(); c.arc(cx + ex, cy + ey - er * 0.14, er * 1.5, 0, TAU); c.fill();
    c.fillStyle = '#2b1c12';
    c.beginPath(); c.arc(cx - ex, cy + ey, er, 0, TAU); c.fill();
    c.beginPath(); c.arc(cx + ex, cy + ey, er, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.95)';
    c.beginPath(); c.arc(cx - ex - er * 0.3, cy + ey - er * 0.32, er * 0.3, 0, TAU); c.fill();
    c.beginPath(); c.arc(cx + ex - er * 0.3, cy + ey - er * 0.32, er * 0.3, 0, TAU); c.fill();
    c.beginPath(); c.arc(cx - ex + er * 0.2, cy + ey + er * 0.2, er * 0.13, 0, TAU); c.fill();
    c.beginPath(); c.arc(cx + ex + er * 0.2, cy + ey + er * 0.2, er * 0.13, 0, TAU); c.fill();
    if (r >= 22) {
      c.fillStyle = 'rgba(255,120,150,0.35)';
      c.beginPath(); c.ellipse(cx - r * 0.52, cy + r * 0.26, r * 0.16, r * 0.085, 0, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(cx + r * 0.52, cy + r * 0.26, r * 0.16, r * 0.085, 0, 0, TAU); c.fill();
      c.strokeStyle = '#2b1c12'; c.lineWidth = Math.max(1.3, r * 0.05); c.lineCap = 'round';
      c.beginPath(); c.arc(cx, cy + r * 0.05, r * 0.21, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
    }
  }

  function bakeTextures() {
    for (let lv = 0; lv < FRUITS.length; lv++) {
      const f = FRUITS[lv];
      const pad = Math.max(8, f.r * 0.4);
      const S = (f.r + pad) * 2;
      const cv = document.createElement('canvas');
      cv.width = cv.height = Math.ceil(S * TEX_R);
      const c = cv.getContext('2d');
      c.scale(TEX_R, TEX_R);
      const cx = f.r + pad, cy = f.r + pad, r = f.r;
      c.globalCompositeOperation = 'lighter';
      const gg = c.createRadialGradient(cx, cy, r * 0.5, cx, cy, r + pad);
      gg.addColorStop(0, hexA(f.glow, 0.5));
      gg.addColorStop(1, hexA(f.glow, 0));
      c.beginPath(); c.arc(cx, cy, r + pad, 0, TAU); c.fillStyle = gg; c.fill();
      c.globalCompositeOperation = 'source-over';
      if (f.kind === 'slice') paintSlice(c, cx, cy, r, f, lv);
      else paintBall(c, cx, cy, r, f, lv);
      paintFace(c, cx, cy, r, f, lv);
      texes[lv] = { cv, S };
    }
  }

  let bg = null;
  function paintBackground() {
    const BG_R = 1.5;
    const cv = document.createElement('canvas');
    cv.width = CW * BG_R; cv.height = CH * BG_R;
    const c = cv.getContext('2d');
    c.scale(BG_R, BG_R);
    const g = c.createLinearGradient(0, 0, 0, CH);
    g.addColorStop(0, '#1d0f3d');
    g.addColorStop(0.45, '#170b2e');
    g.addColorStop(1, '#12071f');
    c.fillStyle = g; c.fillRect(0, 0, CW, CH);
    const tg = c.createRadialGradient(CW / 2, 0, 0, CW / 2, 0, CH * 0.9);
    tg.addColorStop(0, 'rgba(124,58,237,0.22)');
    tg.addColorStop(0.5, 'rgba(124,58,237,0.05)');
    tg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = tg; c.fillRect(0, 0, CW, CH);
    const fg2 = c.createLinearGradient(0, CH * 0.82, 0, CH);
    fg2.addColorStop(0, 'rgba(0,0,0,0)');
    fg2.addColorStop(1, 'rgba(0,0,0,0.4)');
    c.fillStyle = fg2; c.fillRect(0, CH * 0.82, CW, CH * 0.18);
    const vg = c.createRadialGradient(CW / 2, CH * 0.45, CH * 0.3, CW / 2, CH * 0.5, CH * 0.85);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.45)');
    c.fillStyle = vg; c.fillRect(0, 0, CW, CH);
    bg = cv;
  }

  const blobs = [
    { x: CW * 0.2, y: CH * 0.25, r: 110, col: 'rgba(168,85,247,', sp: 0.5, ph: 0 },
    { x: CW * 0.8, y: CH * 0.4, r: 130, col: 'rgba(255,107,157,', sp: 0.4, ph: 2 },
    { x: CW * 0.5, y: CH * 0.85, r: 100, col: 'rgba(255,177,77,', sp: 0.6, ph: 4 },
  ];
  const sparkles = [];
  for (let i = 0; i < 16; i++) {
    sparkles.push({ x: Math.random() * CW, y: Math.random() * CH, s: 0.6 + Math.random() * 1.4, ph: Math.random() * TAU, sp: 0.4 + Math.random() * 0.8 });
  }

  let engine, world;
  const wallBodies = [];
  function initPhysics() {
    engine = Engine.create({ gravity: { x: 0, y: GRAVITY }, positionIterations: 12, velocityIterations: 10, constraintIterations: 4 });
    world = engine.world;
    const wo = { isStatic: true, friction: 0.5, restitution: 0.15, label: 'wall' };
    wallBodies.length = 0;
    wallBodies.push(
      Bodies.rectangle(-15, CH / 2, 30, CH * 2 + 100, wo),
      Bodies.rectangle(CW + 15, CH / 2, 30, CH * 2 + 100, wo),
      Bodies.rectangle(CW / 2, CH + 15, CW + 60, 30, wo)
    );
    Composite.add(world, wallBodies);
  }

  function randomFruitLevel() {
    const w = [30, 26, 20, 12, 8, 4];
    const t = w.reduce((a, b) => a + b, 0);
    let r = Math.random() * t;
    for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return Math.min(i, FRUITS.length - 1); }
    return 0;
  }

  const fruitBodies = new Map();
  function createFruitBody(x, y, level, isDrop) {
    const r = FRUITS[level].r;
    const body = Bodies.circle(x, y, r, {
      restitution: 0.2, friction: 0.6, frictionAir: 0.008, frictionStatic: 1.0,
      density: 0.001 + level * 0.0002, label: 'fruit',
      collisionFilter: { group: 0, category: 0x0001, mask: 0x0001 }, slop: 0.01,
    });
    body.fruitLevel = level;
    const info = { level, body, dropTime: isDrop ? Date.now() : 0, scale: isDrop ? 0.35 : 1, squash: 0 };
    fruitBodies.set(body.id, info);
    body.info = info;
    Composite.add(world, body);
    return body;
  }

  const parts = [], rings = [], flashes = [], floaters = [];

  function burst(x, y, level) {
    const f = FRUITS[level];
    const cols = [f.glow, f.kind === 'slice' ? f.flesh : f.body[1], '#ffffff'];
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * TAU;
      const sp = 1.5 + Math.random() * 4.5;
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, r: 1.5 + Math.random() * 2.5, col: cols[i % 3], life: 0.7 + Math.random() * 0.4, decay: 0.012 + Math.random() * 0.008, kind: 'dot' });
    }
    for (let i = 0; i < 7; i++) {
      const a = Math.random() * TAU;
      const sp = 1 + Math.random() * 2.5;
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, r: 2 + Math.random() * 3, col: '#ffd166', life: 0.9 + Math.random() * 0.2, decay: 0.012, kind: 'star' });
    }
    rings.push({ x, y, r: 4, life: 1, col: f.glow });
    flashes.push({ x, y, r: 26 + level * 6, life: 1 });
  }

  function dust(x, y, amt) {
    for (let i = 0; i < amt; i++) {
      const a = Math.PI * (0.7 + Math.random() * 0.6);
      const sp = 0.5 + Math.random() * 1.5;
      parts.push({ x: x + (Math.random() - 0.5) * 8, y, vx: Math.cos(a) * sp, vy: -Math.abs(Math.sin(a)) * sp - 0.3, r: 1 + Math.random() * 1.5, col: 'rgba(255,255,255,0.5)', life: 0.4 + Math.random() * 0.3, decay: 0.03, kind: 'dot' });
    }
  }

  function updateFx(dt) {
    const k = Math.min(2, dt / 16.67);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.x += p.vx * k; p.y += p.vy * k; p.vy += 0.14 * k; p.vx *= 0.97;
      p.life -= p.decay * k;
      if (p.life <= 0) parts.splice(i, 1);
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const rw = rings[i];
      rw.r += 1.6 * k; rw.life -= 0.035 * k;
      if (rw.life <= 0) rings.splice(i, 1);
    }
    for (let i = flashes.length - 1; i >= 0; i--) {
      flashes[i].life -= 0.05 * k;
      if (flashes[i].life <= 0) flashes.splice(i, 1);
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      const fl = floaters[i];
      fl.y += fl.vy * k; fl.life -= 0.016 * k;
      if (fl.life <= 0) floaters.splice(i, 1);
    }
  }

  const mergeQueue = [];
  let comboCount = 0, comboTimer = 0, comboPop = 0, comboPeak = 0;
  let mergesThisGame = 0, melonsThisGame = 0;
  let games = 0, mergesTotal = 0, melonsTotal = 0, comboBest = 0;
  let score = 0, displayScore = 0, best = 0, bestAtStart = 0;
  let currentLevel = 0, nextLevel = 0, dropX = CW / 2;
  let canDrop = true, gameOver = false, paused = false, restarting = false;
  let dangerTimer = 0, shake = 0, hitstop = 0, nextPop = 0, recordShown = false;
  let soundOn = true, vibrateOn = true;
  let endTimer = null;

  function loadStore() {
    try {
      best = parseInt(localStorage.getItem('wm_best') || '0', 10) || 0;
      games = parseInt(localStorage.getItem('wm_games') || '0', 10) || 0;
      mergesTotal = parseInt(localStorage.getItem('wm_merges') || '0', 10) || 0;
      melonsTotal = parseInt(localStorage.getItem('wm_melons') || '0', 10) || 0;
      comboBest = parseInt(localStorage.getItem('wm_combo') || '0', 10) || 0;
      soundOn = localStorage.getItem('wm_sound') !== '0';
      vibrateOn = localStorage.getItem('wm_vib') !== '0';
    } catch (e) {}
  }
  function saveStore() {
    try {
      localStorage.setItem('wm_best', String(best));
      localStorage.setItem('wm_games', String(games));
      localStorage.setItem('wm_merges', String(mergesTotal));
      localStorage.setItem('wm_melons', String(melonsTotal));
      localStorage.setItem('wm_combo', String(comboBest));
      localStorage.setItem('wm_sound', soundOn ? '1' : '0');
      localStorage.setItem('wm_vib', vibrateOn ? '1' : '0');
    } catch (e) {}
  }
  loadStore();
  bestAtStart = best;

  const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

  const AudioSys = {
    ctx: null, master: null,
    init() {
      if (this.ctx) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.5;
        this.master.connect(this.ctx.destination);
      } catch (e) {}
    },
    resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
    tone(o) {
      if (!soundOn || !this.ctx) return;
      const t = this.ctx.currentTime + (o.delay || 0);
      const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(o.freq, t);
      if (o.end) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.end), t + o.dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(o.vol || 0.15, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
      osc.connect(g); g.connect(this.master);
      osc.start(t); osc.stop(t + o.dur + 0.06);
    },
    noise(o) {
      if (!soundOn || !this.ctx) return;
      const t = this.ctx.currentTime + (o.delay || 0);
      const len = Math.floor(this.ctx.sampleRate * (o.dur || 0.12));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
      const src = this.ctx.createBufferSource(); src.buffer = buf;
      const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.freq || 900;
      const g = this.ctx.createGain(); g.gain.value = o.vol || 0.12;
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t);
    },
    pluck(freq, dur, vol, delay) {
      const d = delay || 0;
      this.tone({ freq, dur, vol, delay: d, type: 'triangle' });
      this.tone({ freq: freq * 2, dur: dur * 0.55, vol: vol * 0.3, delay: d, type: 'sine' });
      this.tone({ freq: freq * 3, dur: dur * 0.32, vol: vol * 0.12, delay: d, type: 'sine' });
    },
    click() { this.tone({ freq: 780, end: 560, dur: 0.06, type: 'triangle', vol: 0.06 }); },
    drop() { this.tone({ freq: 170, end: 62, dur: 0.16, vol: 0.24 }); this.noise({ dur: 0.06, vol: 0.08, freq: 320 }); },
    bounce(v) { this.tone({ freq: 340, end: 265, dur: 0.045, type: 'sine', vol: Math.min(0.08, v * 0.009) }); },
    merge(lv) {
      const f = SCALE[Math.min(lv, SCALE.length - 1)];
      this.pluck(f, 0.2, 0.19);
      this.pluck(f * 2, 0.14, 0.075, 0.045);
    },
    mega() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => this.pluck(f, 0.34, 0.17, i * 0.11));
      this.tone({ freq: 2093, dur: 0.4, vol: 0.04, delay: 0.35 });
      this.noise({ dur: 0.35, vol: 0.05, freq: 5200, delay: 0.33 });
    },
    over() {
      this.pluck(659.25, 0.34, 0.13, 0);
      this.pluck(523.25, 0.34, 0.13, 0.17);
      this.pluck(392.0, 0.38, 0.12, 0.34);
      this.pluck(329.63, 0.62, 0.11, 0.51);
    },
    record() {
      const notes = [392.0, 523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => this.pluck(f, i === 4 ? 0.62 : 0.3, 0.15, i * 0.09));
    },
  };

  function vibe(ms) {
    if (vibrateOn && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} }
  }

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = CW * DPR; canvas.height = CH * DPR;

  const nextCanvas = document.getElementById('nextCanvas');
  const nextCtx = nextCanvas.getContext('2d');
  const scoreVal = document.getElementById('scoreVal');
  const bestVal = document.getElementById('bestVal');
  const overlay = document.getElementById('overlay');
  const pauseOverlay = document.getElementById('pauseOverlay');
  const oScore = document.getElementById('oScore');
  const oBest = document.getElementById('oBest');
  const oRecord = document.getElementById('oRecord');
  const statMerges = document.getElementById('statMerges');
  const statCombo = document.getElementById('statCombo');
  const statMelons = document.getElementById('statMelons');
  const statGames = document.getElementById('statGames');
  const restartBtn = document.getElementById('restartBtn');
  const restartBtn2 = document.getElementById('restartBtn2');
  const resumeBtn = document.getElementById('resumeBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  const soundBtn = document.getElementById('soundBtn');
  const switchSound = document.getElementById('switchSound');
  const switchVib = document.getElementById('switchVib');
  const chainEl = document.getElementById('chain');
  const fxCanvas = document.getElementById('fxCanvas');
  const fxCtx = fxCanvas.getContext('2d');

  let confettiArr = [];
  let chainCells = [];

  function setupCollision() {
    Events.on(engine, 'collisionStart', (e) => {
      for (const p of e.pairs) {
        const a = p.bodyA, b = p.bodyB;
        const ia = fruitBodies.get(a.id), ib = fruitBodies.get(b.id);
        if (ia && ib && ia.level === ib.level && ia.level < FRUITS.length - 1 && !a._merged && !b._merged) {
          a._merged = b._merged = true;
          mergeQueue.push({ bodyA: a, bodyB: b, level: ia.level });
        }
        const speed = Math.hypot(a.velocity.x - b.velocity.x, a.velocity.y - b.velocity.y);
        if (ia && speed > 3.5) ia.squash = Math.min(0.16, speed * 0.012);
        if (ib && speed > 3.5) ib.squash = Math.min(0.16, speed * 0.012);
        if (ia && !ib) {
          if (b.position.y > CH - 20 && speed > 2.2) {
            dust((a.position.x + b.position.x) / 2, Math.min(a.position.y, b.position.y) + 4, 5);
            AudioSys.bounce(speed);
          }
        } else if (ib && !ia) {
          if (a.position.y > CH - 20 && speed > 2.2) {
            dust((a.position.x + b.position.x) / 2, Math.min(a.position.y, b.position.y) + 4, 5);
            AudioSys.bounce(speed);
          }
        }
      }
    });
  }

  function processMerges() {
    let comboSize = 0;
    for (const m of mergeQueue) {
      const iA = fruitBodies.get(m.bodyA.id), iB = fruitBodies.get(m.bodyB.id);
      if (!iA || !iB) continue;
      const mx = (m.bodyA.position.x + m.bodyB.position.x) / 2;
      const my = (m.bodyA.position.y + m.bodyB.position.y) / 2;
      const nl = m.level + 1;
      Composite.remove(world, m.bodyA);
      Composite.remove(world, m.bodyB);
      fruitBodies.delete(m.bodyA.id);
      fruitBodies.delete(m.bodyB.id);
      const nb = createFruitBody(mx, my, nl, false);
      nb.info.scale = 0.35;
      Body.setVelocity(nb, { x: 0, y: -3 });
      score += FRUITS[nl].sc;
      mergesThisGame++;
      if (nl === 10) {
        melonsThisGame++;
        hitstop = 110;
        AudioSys.mega();
        vibe(60);
        startConfetti(80, mx, my - 20);
      } else {
        AudioSys.merge(nl);
        vibe(8);
      }
      burst(mx, my, nl);
      floaters.push({ x: mx, y: my - FRUITS[nl].r * 0.6, txt: '+' + FRUITS[nl].sc, col: '#ffd166', life: 1.1, vy: -0.9, size: 15 + nl });
      if (chainCells[nl]) {
        chainCells[nl].classList.add('hit');
        setTimeout(() => chainCells[nl] && chainCells[nl].classList.remove('hit'), 600);
      }
      comboCount++;
      comboTimer = 2200;
      comboPop = 1;
      comboPeak = Math.max(comboPeak, comboCount);
      shake = Math.min(9, 2 + nl * 0.7);
      comboSize++;
    }
    if (comboSize > 0) {
      if (comboCount >= 2) {
        const bonus = comboCount * 3;
        score += bonus;
        floaters.push({ x: CW / 2, y: CH * 0.32, txt: 'COMBO ×' + comboCount + '  +' + bonus, col: '#ff9d5c', life: 1.4, vy: -1.1, size: 22 });
      }
      if (score > best && bestAtStart > 0 && !recordShown) {
        recordShown = true;
        floaters.push({ x: CW / 2, y: CH * 0.42, txt: '新纪录!', col: '#ffd166', life: 1.6, vy: -1.0, size: 30 });
        AudioSys.record();
      }
      if (score > best) {
        best = score;
        bestVal.textContent = '最高 ' + best;
        saveStore();
      }
    }
    mergeQueue.length = 0;
  }

  function checkGameOver() {
    if (gameOver) return;
    const now = Date.now();
    let settledHigh = CH;
    for (const [, info] of fruitBodies) {
      if (info.dropTime && (now - info.dropTime) < SAFE_TIME) continue;
      const top = info.body.position.y - FRUITS[info.level].r;
      if (top < settledHigh) settledHigh = top;
    }
    if (settledHigh < DANGER_Y) {
      dangerTimer++;
      if (dangerTimer > 130) endGame();
    } else {
      dangerTimer = Math.max(0, dangerTimer - 2);
    }
  }

  function endGame() {
    gameOver = true;
    canDrop = false;
    AudioSys.over();
    games++;
    mergesTotal += mergesThisGame;
    melonsTotal += melonsThisGame;
    comboBest = Math.max(comboBest, comboPeak);
    saveStore();
    const isRecord = score > bestAtStart && score > 0;
    endTimer = setTimeout(() => {
      if (restarting) return;
      oScore.textContent = score;
      oBest.textContent = '最高 ' + best;
      oRecord.style.display = isRecord ? '' : 'none';
      statMerges.textContent = mergesThisGame;
      statCombo.textContent = comboPeak;
      statMelons.textContent = melonsThisGame;
      statGames.textContent = games;
      overlay.classList.add('show');
      if (isRecord) {
        startConfetti(140);
        AudioSys.record();
      }
    }, 650);
  }

  function dropFruit() {
    if (!canDrop || gameOver || paused) return;
    canDrop = false;
    const lv = currentLevel;
    createFruitBody(clamp(dropX, FRUITS[lv].r + 3, CW - FRUITS[lv].r - 3), DROP_Y, lv, true);
    currentLevel = nextLevel;
    nextLevel = randomFruitLevel();
    updateNext();
    updateChain();
    comboCount = 0;
    comboTimer = 0;
    AudioSys.drop();
    setTimeout(() => { canDrop = true; }, DROP_COOLDOWN);
  }

  function landingY(x) {
    try {
      const hits = Ray.cast(Composite.allBodies(world), { x, y: DROP_Y }, { x, y: CH + 30 });
      if (hits && hits.length) return hits[0].point.y;
    } catch (e) {}
    return CH;
  }

  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (CW / rect.width),
      y: (e.clientY - rect.top) * (CH / rect.height),
    };
  }

  let pointerDown = false;
  function onDown(e) {
    AudioSys.init();
    AudioSys.resume();
    pointerDown = true;
    if (!gameOver && !paused) {
      dropX = clamp(getPos(e).x, 10, CW - 10);
    }
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  }
  function onMove(e) {
    if (pointerDown && !gameOver && !paused) {
      dropX = clamp(getPos(e).x, 10, CW - 10);
    }
  }
  function onUp(e) {
    if (pointerDown) {
      pointerDown = false;
      if (!gameOver && !paused) {
        dropX = clamp(getPos(e).x, 10, CW - 10);
        dropFruit();
      }
    }
  }
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', () => { pointerDown = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  document.addEventListener('keydown', (e) => {
    AudioSys.init();
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      if (!paused && !gameOver) dropFruit();
    } else if (e.code === 'ArrowLeft') {
      e.preventDefault();
      dropX = clamp(dropX - 18, 10, CW - 10);
    } else if (e.code === 'ArrowRight') {
      e.preventDefault();
      dropX = clamp(dropX + 18, 10, CW - 10);
    } else if (e.code === 'KeyP') {
      setPaused(!paused);
    } else if (e.code === 'KeyR' && gameOver) {
      restartGame();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !gameOver && !paused) setPaused(true);
  });

  function setPaused(v) {
    if (gameOver || v === paused) return;
    paused = v;
    pauseOverlay.classList.toggle('show', v);
    if (!v) AudioSys.click();
  }
  pauseBtn.addEventListener('click', () => { AudioSys.init(); AudioSys.click(); setPaused(!paused); });
  resumeBtn.addEventListener('click', () => setPaused(false));

  function setSound(v) {
    soundOn = v;
    soundBtn.classList.toggle('off', !v);
    switchSound.classList.toggle('on', v);
    saveStore();
  }
  function setVib(v) {
    vibrateOn = v;
    switchVib.classList.toggle('on', v);
    saveStore();
  }
  soundBtn.addEventListener('click', () => { AudioSys.init(); setSound(!soundOn); });
  switchSound.addEventListener('click', () => { AudioSys.init(); setSound(!soundOn); });
  switchVib.addEventListener('click', () => { setVib(!vibrateOn); AudioSys.click(); });

  function drawNext() {
    nextCtx.clearRect(0, 0, 120, 120);
    const tex = texes[nextLevel];
    const s = 1 + nextPop * 0.35;
    nextCtx.save();
    nextCtx.translate(60, 60);
    nextCtx.scale(s, s);
    nextCtx.drawImage(tex.cv, -tex.S / 2, -tex.S / 2, tex.S, tex.S);
    nextCtx.restore();
  }
  function updateNext() {
    nextPop = 1;
    drawNext();
  }

  function buildChain() {
    chainEl.innerHTML = '';
    chainCells = [];
    for (let i = 0; i < FRUITS.length; i++) {
      const cell = document.createElement('div');
      cell.className = 'chain-cell';
      const cv = document.createElement('canvas');
      cv.width = cv.height = 34;
      cell.appendChild(cv);
      chainEl.appendChild(cell);
      chainCells.push(cell);
      const c = cv.getContext('2d');
      const tex = texes[i];
      const sz = tex.S * 0.8;
      c.drawImage(tex.cv, (34 - sz) / 2, (34 - sz) / 2, sz, sz);
    }
  }
  function updateChain() {
    chainCells.forEach((cell, i) => cell.classList.toggle('cur', i === currentLevel));
  }

  function sizeFx() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    fxCanvas.width = window.innerWidth * dpr;
    fxCanvas.height = window.innerHeight * dpr;
  }
  window.addEventListener('resize', sizeFx);

  function startConfetti(n, fx, fy) {
    const cols = ['#ffd166', '#ff5c8a', '#8b5cf6', '#66d96a', '#ff9d5c', '#5cc9ff', '#ffffff'];
    confettiArr.length = 0;
    for (let i = 0; i < n; i++) {
      confettiArr.push({
        x: fx != null ? fx + (Math.random() - 0.5) * 160 : Math.random() * window.innerWidth,
        y: fx != null ? fy + (Math.random() - 0.5) * 120 : -20 - Math.random() * 240,
        vx: (Math.random() - 0.5) * 4,
        vy: 1.5 + Math.random() * 3.5,
        rot: Math.random() * TAU,
        vr: (Math.random() - 0.5) * 0.3,
        w: 5 + Math.random() * 6,
        h: 8 + Math.random() * 8,
        col: cols[i % cols.length],
        life: 1,
      });
    }
  }

  function drawConfetti(dt) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (!confettiArr.length) return;
    const k = Math.min(2, dt / 16.67);
    for (const cf of confettiArr) {
      cf.vy += 0.16 * k;
      cf.x += cf.vx * k;
      cf.y += cf.vy * k;
      cf.rot += cf.vr * k;
      if (cf.y > window.innerHeight + 40) cf.life = 0;
    }
    confettiArr = confettiArr.filter((cf) => cf.life > 0);
    for (const cf of confettiArr) {
      fxCtx.save();
      fxCtx.translate(cf.x, cf.y);
      fxCtx.rotate(cf.rot);
      fxCtx.fillStyle = cf.col;
      fxCtx.fillRect(-cf.w / 2, -cf.h / 2, cf.w, cf.h);
      fxCtx.restore();
    }
  }

  function drawStar(c, x, y, r, life) {
    c.save();
    c.translate(x, y);
    c.rotate(t * 0.004);
    c.fillStyle = '#ffd166';
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 === 0 ? r * life * 1.4 : r * life * 0.55;
      const a = (i / 10) * TAU - Math.PI / 2;
      if (i === 0) c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    c.closePath();
    c.fill();
    c.restore();
  }

  function drawGuide(tsc) {
    const lv = currentLevel, fr = FRUITS[lv].r;
    const gy = DROP_Y + Math.sin(tsc * 2.4) * 2.5;
    const lp = landingY(dropX);
    const gg = ctx.createRadialGradient(dropX, gy, 0, dropX, gy, fr * 1.6);
    gg.addColorStop(0, hexA(FRUITS[lv].glow, 0.3));
    gg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gg;
    ctx.beginPath(); ctx.arc(dropX, gy, fr * 1.6, 0, TAU); ctx.fill();
    ctx.save();
    const lg = ctx.createLinearGradient(0, gy, 0, lp);
    lg.addColorStop(0, 'rgba(255,255,255,0.28)');
    lg.addColorStop(1, 'rgba(255,255,255,0.04)');
    ctx.strokeStyle = lg;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 7]);
    ctx.lineDashOffset = -tsc * 30;
    ctx.beginPath(); ctx.moveTo(dropX, gy + fr); ctx.lineTo(dropX, lp); ctx.stroke();
    ctx.restore();
    const tex = texes[lv];
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.drawImage(tex.cv, dropX - tex.S / 2, gy - tex.S / 2, tex.S, tex.S);
    ctx.restore();
    const pulse = 0.5 + 0.5 * Math.sin(tsc * 6);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,209,102,' + (0.35 + pulse * 0.35) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(dropX, lp, 8 + pulse * 5, 0, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(255,209,102,' + (0.5 + pulse * 0.3) + ')';
    ctx.beginPath(); ctx.arc(dropX, lp, 2.5, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function render(tsc) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, CW, CH);
    ctx.save();
    if (shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      shake *= 0.88;
    } else {
      shake = 0;
    }
    ctx.drawImage(bg, 0, 0, CW, CH);

    for (const b of blobs) {
      const a = 0.05 + 0.03 * Math.sin(tsc * b.sp + b.ph);
      ctx.save();
      ctx.globalAlpha = a;
      const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      g.addColorStop(0, b.col + '1)');
      g.addColorStop(1, b.col + '0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
      ctx.restore();
    }
    for (const s of sparkles) {
      const a = (0.3 + 0.3 * Math.sin(tsc * s.sp + s.ph)) * (s.s / 2.5);
      ctx.save();
      ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.s * 0.7, 0, TAU); ctx.fill();
      ctx.restore();
    }

    if (dangerTimer > 0) {
      const da = Math.min(1, dangerTimer / 80);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,80,90,' + (0.3 + da * 0.4 + Math.sin(tsc * 10) * 0.15) + ')';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -tsc * 50;
      ctx.beginPath(); ctx.moveTo(0, DANGER_Y); ctx.lineTo(CW, DANGER_Y); ctx.stroke();
      ctx.restore();
      const vg = ctx.createLinearGradient(0, 0, 0, DANGER_Y + 30);
      vg.addColorStop(0, 'rgba(255,50,70,' + (da * 0.16) + ')');
      vg.addColorStop(1, 'rgba(255,50,70,0)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, CW, DANGER_Y + 30);
    }

    if (canDrop && !gameOver && !paused) drawGuide(tsc);

    for (const [, info] of fruitBodies) {
      const b = info.body, lv = info.level, fr = FRUITS[lv].r;
      const px = b.position.x, py = b.position.y;
      const hFrac = clamp(1 - (CH - py) / CH, 0, 1);
      const sw = fr * (0.7 + hFrac * 0.45);
      ctx.save();
      ctx.globalAlpha = 0.16 + hFrac * 0.22;
      const sg = ctx.createRadialGradient(px, CH - 3, 0, px, CH - 3, sw);
      sg.addColorStop(0, 'rgba(0,0,0,0.65)');
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.ellipse(px, CH - 3, sw, sw * 0.16, 0, 0, TAU); ctx.fill();
      ctx.restore();
      if (info.scale < 1) info.scale = Math.min(1, info.scale + 0.14);
      let sx = 1, sy = 1;
      if (info.squash > 0.003) {
        sx = 1 + info.squash;
        sy = 1 - info.squash * 0.75;
        info.squash *= 0.86;
      }
      const tex = texes[lv];
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(b.angle);
      ctx.scale(info.scale * sx, info.scale * sy);
      ctx.drawImage(tex.cv, -tex.S / 2, -tex.S / 2, tex.S, tex.S);
      ctx.restore();
    }

    for (const rw of rings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, rw.life) * 0.55;
      ctx.strokeStyle = rw.col;
      ctx.lineWidth = 2 * rw.life + 0.5;
      ctx.beginPath(); ctx.arc(rw.x, rw.y, rw.r, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    for (const f of flashes) {
      ctx.save();
      ctx.globalAlpha = f.life * 0.5;
      const rad = f.r * (1.7 - f.life * 0.7);
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, rad);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.3, 'rgba(255,255,255,0.65)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(f.x, f.y, rad, 0, TAU); ctx.fill();
      ctx.restore();
    }
    for (const p of parts) {
      const a = Math.max(0, Math.min(1, p.life * 1.4));
      ctx.save();
      ctx.globalAlpha = a;
      if (p.kind === 'star') {
        drawStar(ctx, p.x, p.y, p.r, p.life);
      } else {
        ctx.fillStyle = p.col;
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.4, p.r * a), 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    for (const fl of floaters) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, fl.life * 1.2));
      ctx.font = '800 ' + fl.size + 'px "Baloo 2","PingFang SC",sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = fl.col;
      ctx.shadowBlur = 10;
      ctx.fillStyle = fl.col;
      ctx.fillText(fl.txt, fl.x, fl.y);
      ctx.restore();
    }

    if (comboCount >= 2 && comboTimer > 0) {
      const s = 1 + comboPop * 0.35;
      comboPop *= 0.88;
      ctx.save();
      ctx.translate(CW / 2, 80);
      ctx.scale(s, s);
      ctx.font = '800 20px "Baloo 2","PingFang SC",sans-serif';
      ctx.textAlign = 'center';
      const txt = 'COMBO ×' + comboCount;
      const w = ctx.measureText(txt).width;
      ctx.fillStyle = 'rgba(24,10,40,0.72)';
      ctx.beginPath();
      ctx.moveTo(-w / 2 - 14, -17); ctx.lineTo(w / 2 + 14, -17);
      ctx.quadraticCurveTo(w / 2 + 18, -17, w / 2 + 18, -13);
      ctx.lineTo(w / 2 + 18, 13);
      ctx.quadraticCurveTo(w / 2 + 18, 17, w / 2 + 14, 17);
      ctx.lineTo(-w / 2 - 14, 17);
      ctx.quadraticCurveTo(-w / 2 - 18, 17, -w / 2 - 18, 13);
      ctx.lineTo(-w / 2 - 18, -13);
      ctx.quadraticCurveTo(-w / 2 - 18, -17, -w / 2 - 14, -17);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,209,102,0.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.fillText(txt, 0, 6);
      ctx.restore();
    }

    ctx.restore();
  }

  let t = 0, lastT = 0;
  function loop(ts) {
    const dt = Math.min(20, (ts - lastT) || 16.7);
    lastT = ts;
    if (!paused) {
      t += dt;
      if (hitstop > 0) {
        hitstop -= dt;
      } else if (!gameOver) {
        Engine.update(engine, dt);
        processMerges();
        checkGameOver();
      }
      updateFx(dt);
      if (comboTimer > 0) {
        comboTimer -= dt;
        if (comboTimer <= 0) { comboCount = 0; comboPop = 0; }
      }
      if (nextPop > 0.02) { nextPop *= 0.85; drawNext(); }
      else nextPop = 0;
      if (displayScore !== score) {
        displayScore += (score - displayScore) * 0.16;
        if (Math.abs(score - displayScore) < 1) displayScore = score;
        scoreVal.textContent = Math.round(displayScore);
      }
    }
    render(t / 1000);
    drawConfetti(dt);
    requestAnimationFrame(loop);
  }

  function restartGame() {
    restarting = true;
    clearTimeout(endTimer);
    for (const [, info] of fruitBodies) Composite.remove(world, info.body);
    fruitBodies.clear();
    parts.length = 0; rings.length = 0; flashes.length = 0; floaters.length = 0;
    confettiArr.length = 0;
    mergeQueue.length = 0;
    score = 0; displayScore = 0;
    dangerTimer = 0; gameOver = false; canDrop = true; paused = false;
    comboCount = 0; comboTimer = 0; comboPop = 0; comboPeak = 0;
    mergesThisGame = 0; melonsThisGame = 0; recordShown = false;
    shake = 0; hitstop = 0;
    bestAtStart = best;
    scoreVal.textContent = '0';
    bestVal.textContent = '最高 ' + best;
    overlay.classList.remove('show');
    pauseOverlay.classList.remove('show');
    currentLevel = randomFruitLevel();
    nextLevel = randomFruitLevel();
    dropX = CW / 2;
    updateNext();
    updateChain();
    setTimeout(() => { restarting = false; }, 700);
  }

  restartBtn.addEventListener('click', () => { AudioSys.init(); AudioSys.click(); restartGame(); });
  restartBtn2.addEventListener('click', () => { AudioSys.init(); AudioSys.click(); restartGame(); });

  paintBackground();
  bakeTextures();
  buildChain();
  initPhysics();
  setupCollision();
  currentLevel = randomFruitLevel();
  nextLevel = randomFruitLevel();
  setSound(soundOn);
  setVib(vibrateOn);
  bestVal.textContent = '最高 ' + best;
  updateNext();
  updateChain();
  sizeFx();
  lastT = performance.now();
  requestAnimationFrame(loop);
})();


