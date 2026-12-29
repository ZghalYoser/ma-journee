import { useEffect, useRef, useState } from 'react';
import { exercise, type Pose } from '../data/sport.ts';
type P = [number, number];
const TH = 54, SH = 54, UA = 34, FA = 36;
/** Articulation intermédiaire (genou, coude) par cinématique inverse à deux segments. */
function joint(a: P, c: P, l1: number, l2: number, side: number): P {
  const dx = c[0] - a[0], dy = c[1] - a[1], d = Math.hypot(dx, dy) || 1, t = Math.max(l1 + l2, d + 0.01) / (l1 + l2), L1 = l1 * t, L2 = l2 * t;
  const m = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - m * m)) * side;
  return [a[0] + (m * dx) / d + (h * dy) / d, a[1] + (m * dy) / d - (h * dx) / d];
}
const mix = (a: number, b: number, k: number) => a + (b - a) * k, mp = (a: P, b: P, k: number): P => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
export function lerp(a: Pose, b: Pose, k: number): Pose { return { hip: mp(a.hip, b.hip, k), neck: mp(a.neck, b.neck, k), head: mp(a.head!, b.head!, k), hands: [mp(a.hands[0], b.hands[0], k), mp(a.hands[1], b.hands[1], k)], feet: [mp(a.feet[0], b.feet[0], k), mp(a.feet[1], b.feet[1], k)] }; }
/** Membre effilé entre trois points, sans couture au niveau de l'articulation. */
function limb(a: P, j: P, c: P, w0: number, w1: number, w2: number) {
  const seg = (p: P, q: P, r: number, s: number) => { const an = Math.atan2(q[1] - p[1], q[0] - p[0]), x = Math.sin(an), y = -Math.cos(an); const f = (n: number) => n.toFixed(1);
    return `M${f(p[0] + x * r)} ${f(p[1] + y * r)}L${f(q[0] + x * s)} ${f(q[1] + y * s)}A${s} ${s} 0 0 1 ${f(q[0] - x * s)} ${f(q[1] - y * s)}L${f(p[0] - x * r)} ${f(p[1] - y * r)}A${r} ${r} 0 0 1 ${f(p[0] + x * r)} ${f(p[1] + y * r)}Z`; };
  return seg(a, j, w0, w1) + seg(j, c, w1, w2);
}
const LEG = '#9A5A72', LEG_B = '#7F465D', TOP = '#B56F88', SKIN = '#EDB898', SKIN_B = '#D99E7E', HAIR = '#3B2420';
export function draw(p: Pose, id: string) {
  const e = exercise(id), front = e.view === 'f', k = e.bend?.k ?? [0.001, 0.001], el = e.bend?.e ?? [0.001, 0.001];
  const [hx, hy] = p.hip, [nx, ny] = p.neck, an = Math.atan2(ny - hy, nx - hx), px = -Math.sin(an), py = Math.cos(an);
  const hips: P[] = front ? [[hx - 11, hy], [hx + 11, hy]] : [[hx, hy], [hx, hy]], sh: P = [nx - Math.cos(an) * 12, ny - Math.sin(an) * 12];
  const shs: P[] = front ? [[sh[0] + px * -19, sh[1] + py * -19], [sh[0] + px * 19, sh[1] + py * 19]] : [sh, sh];
  if (front) shs.sort((a, b) => a[0] - b[0]);
  const leg = (i: number, back: boolean) => { const f = p.feet[i], kn = joint(hips[i], f, TH, SH, k[i]), a = Math.atan2(f[1] - kn[1], f[0] - kn[0]), ank: P = f;
    const lying = Math.abs(Math.cos(a)) > 0.8, onFloor = f[1] > 200 && !lying, dir = front ? (i ? 1 : -1) * 0.45 : 1; const skin = back ? SKIN_B : SKIN;
    const tx = onFloor ? 15 * dir : Math.cos(a) * 5 - (['birddog', 'donkey', 'enfant', 'chatvache', 'planche'].includes(id) ? -Math.cos(a) * 9 : Math.sin(a) * -0), ty = onFloor ? 3 : ['pince', 'bug'].includes(id) ? -14 : Math.sin(a) * 12;
    return <g key={'l' + i}><path d={limb(ank, [ank[0] + tx * 0.5, ank[1] + ty * 0.5], [ank[0] + tx, ank[1] + ty], 5, 5, 3.6)} fill={skin} /><path d={limb(hips[i], kn, ank, 14, 9.5, 5.6)} fill={back ? LEG_B : LEG} /></g>; };
  const arm = (i: number, back: boolean) => { const h = p.hands[i], ej = joint(shs[i], h, UA, FA, el[i]), m: P = [mix(shs[i][0], ej[0], 0.45), mix(shs[i][1], ej[1], 0.45)];
    return <g key={'a' + i}><path d={limb(shs[i], ej, h, 6.6, 5.2, 3.7)} fill={back ? SKIN_B : SKIN} /><circle cx={h[0]} cy={h[1]} r="4.8" fill={back ? SKIN_B : SKIN} /><path d={limb(shs[i], m, m, 7.8, 6.8, 6.6)} fill={back ? '#9C5C74' : TOP} /></g>; };
  const at = (t: number, w: number): P => [hx + (nx - hx) * t + px * w, hy + (ny - hy) * t + py * w];
  const q = (a: P) => `${a[0].toFixed(1)} ${a[1].toFixed(1)}`, W = front ? 1.15 : 1;
  const cs = id === 'chatvache' ? (p.head![1] - 142) * 0.6 * (py < 0 ? 1 : -1) : 0; // dos rond : la ligne médiane se courbe avec la tête
  const torso = `M${q(at(-0.1, -11 * W))}C${q(at(0.14, -17 * W + cs * 0.5))} ${q(at(0.34, -9.5 * W + cs))} ${q(at(0.5, -10.5 * W + cs))}C${q(at(0.66, -14 * W + cs))} ${q(at(0.86, -15 * W + cs * 0.3))} ${q(at(0.97, -9 * W))}L${q(at(0.97, 9 * W))}C${q(at(0.86, 15 * W + cs * 0.3))} ${q(at(0.66, 14 * W + cs))} ${q(at(0.5, 10.5 * W + cs))}C${q(at(0.34, 9.5 * W + cs))} ${q(at(0.14, 17 * W + cs * 0.5))} ${q(at(-0.1, 11 * W))}Z`;
  const [x, y] = p.head!, ha = Math.atan2(y - ny, x - nx) + Math.PI / 2, deg = (ha * 180) / Math.PI, quad = ['birddog', 'donkey', 'chatvache', 'enfant', 'planche'].includes(id);
  const flip = quad ? -1 : 1;
  return <g>
    {front ? null : arm(1, true)}{front ? <>{leg(0, false)}{leg(1, false)}</> : leg(1, true)}
    <path d={limb(p.neck, mp(p.neck, p.head!, 0.4), p.head!, 6.5, 5.6, 5.6)} fill={SKIN_B} />
    <path d={torso} fill={TOP} /><path d={`M${q(at(-0.1, -11 * W))}C${q(at(0.1, -17 * W))} ${q(at(0.2, -14 * W))} ${q(at(0.26, -12.3 * W))}L${q(at(0.26, 12.3 * W))}C${q(at(0.2, 14 * W))} ${q(at(0.1, 17 * W))} ${q(at(-0.1, 11 * W))}A12 12 0 0 1 ${q(at(-0.1, -11 * W))}Z`} fill={LEG} />
    {front ? null : leg(0, false)}
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(1)}) scale(${flip} 1)`}>
      <circle cx={front ? 0 : -14} cy={front ? -21 : -10} r="8" fill={HAIR} />
      {front ? <><ellipse rx="12.5" ry="15" fill={SKIN} /><path d="M-13.4 2C-15-10-9-17 .5-17C9-17 15-10 13.400 2C11-5 6-9 0-9.500C-6-9-11-5-13.400 2Z" fill={HAIR} /><path d="M-7 1.500q2.500 1.800 5 0M2 1.500q2.500 1.800 5 0" stroke="#5a3a33" strokeWidth="1.200" fill="none" strokeLinecap="round" /><path d="M-3.500 7.500q3.500 2.400 7 0" stroke="#c4626f" strokeWidth="1.500" fill="none" strokeLinecap="round" /></>
        : <><path d="M-7-13C3-17 12-11 12.500-3L15 1.500Q14.500 3 12.600 3L12.300 7Q11 11 6.500 11.500C0 13-9 11-10.500 3Z" fill={SKIN} /><path d="M12-8C8-19-9-18-13-7C-15 1-12 7-7 9C-6 3-3.500-1 0-3C5-4 9-5.500 12-8Z" fill={HAIR} /><path d="M6.500-.8q2 1.600 4 .4" stroke="#5a3a33" strokeWidth="1.200" fill="none" strokeLinecap="round" /><path d="M9 7q1.800.8 3-.2" stroke="#c4626f" strokeWidth="1.400" fill="none" strokeLinecap="round" /><circle cx="-2" cy="2.500" r="2.300" fill={SKIN_B} /></>}
    </g>
    {front ? <>{arm(0, false)}{arm(1, false)}</> : arm(0, false)}
    {e.gear && <g transform={`translate(${p.hands[0][0]} ${p.hands[0][1]})`}><rect x="-3" y="-13" width="6" height="26" rx="3" fill="#8b6b84" /><rect x="-8" y="-19" width="16" height="10" rx="4" fill="#d57fa3" /><rect x="-8" y="9" width="16" height="10" rx="4" fill="#d57fa3" /></g>}
  </g>;
}
export function frameAt(id: string, t: number): Pose {
  const e = exercise(id), n = e.frames.length, u = (t / e.period % 1) * n, i = Math.floor(u), f = u - i;
  const s = Math.min(1, Math.max(0, (f - 0.08) / 0.84)), k = s * s * (3 - 2 * s); return lerp(e.frames[i % n], e.frames[(i + 1) % n], k);
}
export function Figure({ id, playing = true, still = false }: { id: string; playing?: boolean; still?: boolean }) {
  const e = exercise(id), [t, setT] = useState(e.period / e.frames.length * 0.95), last = useRef(0);
  useEffect(() => { if (!playing || still) return; let r = 0; last.current = 0; const f = (n: number) => { if (last.current) setT((x) => x + Math.min(0.1, (n - last.current) / 1000)); last.current = n; r = requestAnimationFrame(f); }; r = requestAnimationFrame(f); return () => cancelAnimationFrame(r); }, [playing, still, id]);
  return <svg className="figure" viewBox={e.flat ? '30 -38 340 276' : '30 66 340 172'} role="img" aria-label={`Démonstration : ${e.name}`}>
    <ellipse cx="200" cy="226" rx="165" ry="7" fill="#E9C9E2" opacity=".55" />
    <rect x={e.flat ? 70 : 46} y="219" width={e.flat ? 260 : 312} height="9" rx="4.500" fill="#C3AEDD" /><rect x={e.flat ? 70 : 46} y="219" width={e.flat ? 260 : 312} height="3.500" rx="1.700" fill="#D8C9EC" />
    {id === 'chaise' && <rect x="128" y="10" width="12" height="210" rx="4" fill="#E7D3EE" />}
    {draw(frameAt(id, t), id)}
  </svg>;
}
