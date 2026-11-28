// LinkPharma V75 — lightweight 3D network globe for the login screen (pure canvas, no dependencies)
import React, { useEffect, useRef } from 'react';

interface Node3 { x: number; y: number; z: number; t: number; ph: number }
interface Link3 { pts: [number, number, number][] }
interface Pulse { l: number; t: number; v: number; hue: boolean }

export const AuthGlobe: React.FC<{ className?: string }> = ({ className }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = window.innerWidth < 760;
    const N = small ? 44 : 66;

    const nodes: Node3[] = [];
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const th = i * 2.399963;
      nodes.push({ x: Math.cos(th) * r, y, z: Math.sin(th) * r, t: i % 2, ph: Math.random() * 6.28 });
    }

    const links: Link3[] = [];
    const seen = new Set<string>();
    nodes.forEach((a, i) => {
      nodes
        .map((b, j) => ({ j, t: b.t, d: (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2 }))
        .filter(q => q.j !== i && q.t !== a.t)
        .sort((u, v) => u.d - v.d)
        .slice(0, 2)
        .forEach(q => {
          const key = i < q.j ? `${i}-${q.j}` : `${q.j}-${i}`;
          if (seen.has(key)) return;
          seen.add(key);
          const b = nodes[q.j];
          const pts: [number, number, number][] = [];
          for (let s = 0; s <= 12; s++) {
            const t = s / 12;
            const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t;
            const m = Math.hypot(x, y, z) || 1;
            const lift = 1 + 0.1 * Math.sin(Math.PI * t);
            pts.push([(x / m) * lift, (y / m) * lift, (z / m) * lift]);
          }
          links.push({ pts });
        });
    });

    const pulses: Pulse[] = [];
    const pulseCount = Math.min(links.length, small ? 12 : 20);
    for (let i = 0; i < pulseCount; i++) {
      pulses.push({ l: (Math.random() * links.length) | 0, t: Math.random(), v: 0.004 + Math.random() * 0.006, hue: Math.random() < 0.5 });
    }

    const makeSprite = (rgb: string) => {
      const s = document.createElement('canvas');
      s.width = s.height = 64;
      const c = s.getContext('2d')!;
      const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.18, `rgba(${rgb},1)`);
      g.addColorStop(0.5, `rgba(${rgb},.28)`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
      return s;
    };
    const sprites = [makeSprite('16,217,165'), makeSprite('233,207,143')];

    let W = 0, H = 0, raf = 0, visible = true, boost = 0, spin = 0;
    let ry = Math.random() * 6, rx = 0.36, tx = 0, ty = 0, px = 0, py = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);
    window.addEventListener('resize', resize);

    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(e => { visible = e[0].isIntersecting; })
      : null;
    io?.observe(canvas);

    const onMove = (e: PointerEvent) => { px = (e.clientX / window.innerWidth) * 2 - 1; py = (e.clientY / window.innerHeight) * 2 - 1; };
    const onDown = () => { boost = 1; };
    window.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerdown', onDown);

    const proj = (x: number, y: number, z: number, cx: number, cy: number, sc: number) => {
      const c1 = Math.cos(ry), s1 = Math.sin(ry);
      const x1 = x * c1 + z * s1, z1 = -x * s1 + z * c1;
      const c2 = Math.cos(rx), s2 = Math.sin(rx);
      const y2 = y * c2 - z1 * s2, z2 = y * s2 + z1 * c2;
      const f = 3.2 / (3.2 - z2);
      return [cx + x1 * sc * f, cy + y2 * sc * f, z2, f] as const;
    };

    const draw = (t: number) => {
      const cx = W / 2, cy = H / 2, sc = Math.min(W * 0.3, H * 0.34);
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';

      const halo = ctx.createRadialGradient(cx, cy, sc * 0.2, cx, cy, sc * 1.6);
      halo.addColorStop(0, 'rgba(16,185,138,.26)');
      halo.addColorStop(1, 'rgba(16,185,138,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, W, H);

      ctx.lineWidth = 1;
      for (let k = -2; k <= 2; k++) {
        const y = k / 3, r = Math.sqrt(1 - y * y);
        ctx.beginPath();
        for (let s = 0; s <= 40; s++) {
          const a = (s / 40) * 6.2832;
          const p = proj(Math.cos(a) * r, y, Math.sin(a) * r, cx, cy, sc);
          if (s) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]);
        }
        ctx.strokeStyle = 'rgba(233,207,143,.10)';
        ctx.stroke();
      }

      // gold orbit ring + satellite
      const tilt = 0.5;
      ctx.beginPath();
      for (let s = 0; s <= 72; s++) {
        const a = (s / 72) * 6.2832;
        const p = proj(Math.cos(a) * 1.4, Math.sin(a) * 1.4 * Math.sin(tilt), Math.sin(a) * 1.4 * Math.cos(tilt), cx, cy, sc);
        if (s) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]);
      }
      ctx.strokeStyle = 'rgba(233,207,143,.28)';
      ctx.stroke();
      const sa = t * 0.0009;
      const sp = proj(Math.cos(sa) * 1.4, Math.sin(sa) * 1.4 * Math.sin(tilt), Math.sin(sa) * 1.4 * Math.cos(tilt), cx, cy, sc);
      ctx.drawImage(sprites[1], sp[0] - 14, sp[1] - 14, 28, 28);

      const projected = links.map(l => l.pts.map(q => proj(q[0], q[1], q[2], cx, cy, sc)));
      projected.forEach(pp => {
        const mz = pp[6][2];
        ctx.beginPath();
        pp.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.strokeStyle = `rgba(94,234,212,${0.05 + (0.3 * (mz + 1.2)) / 2.4})`;
        ctx.stroke();
      });

      pulses.forEach(u => {
        u.t += u.v * (1 + spin * 4);
        if (u.t >= 1) { u.t = 0; u.l = (Math.random() * links.length) | 0; }
        const pp = projected[u.l];
        const f = u.t * (pp.length - 1), i = Math.floor(f), j = Math.min(i + 1, pp.length - 1), k = f - i;
        const x = pp[i][0] + (pp[j][0] - pp[i][0]) * k;
        const y = pp[i][1] + (pp[j][1] - pp[i][1]) * k;
        const z = pp[i][2] + (pp[j][2] - pp[i][2]) * k;
        const s = 11 + 9 * (z + 1.2);
        ctx.globalAlpha = Math.min(1, Math.max(0.15, 0.35 + z * 0.5));
        ctx.drawImage(sprites[u.hue ? 1 : 0], x - s, y - s, s * 2, s * 2);
        ctx.globalAlpha = 1;
      });

      nodes
        .map(n => ({ p: proj(n.x, n.y, n.z, cx, cy, sc), n }))
        .sort((a, b) => a.p[2] - b.p[2])
        .forEach(({ p, n }) => {
          const tw = 0.75 + 0.25 * Math.sin(t * 0.003 + n.ph);
          const s = (8 + (11 * (p[2] + 1)) / 2) * p[3] * 0.9 * tw;
          ctx.globalAlpha = Math.min(1, Math.max(0.2, 0.25 + (p[2] + 1) * 0.45));
          ctx.drawImage(sprites[n.t], p[0] - s, p[1] - s, s * 2, s * 2);
        });
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };

    const frame = (t: number) => {
      if (visible) {
        tx += (px - tx) * 0.05; ty += (py - ty) * 0.05;
        spin += (boost - spin) * 0.08; boost *= 0.97;
        ry += 0.0022 + spin * 0.04 + tx * 0.0016;
        rx = 0.36 + ty * 0.2;
        draw(t);
      }
      raf = requestAnimationFrame(frame);
    };
    if (reduce) draw(0); else raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      io?.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
};
