import { useEffect, useRef, useState } from 'react';
import { exercise, type FacePose, type Pose } from '../data/sport.ts';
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
type C = [number, number][];
/** Silhouette lisse autour d'une ligne : largeur variable, sans couture aux articulations. */
function tube(pts: P[], prof: C, bendy = 0.34): string {
  const line: P[] = []; if (pts.length === 3) { const [a, j, c] = pts, p = mp(j, a, bendy), q = mp(j, c, bendy); for (let i = 0; i <= 6; i++) line.push(mp(a, p, i / 6)); for (let i = 1; i <= 6; i++) { const t = i / 6; line.push(mp(mp(p, j, t), mp(j, q, t), t)); } for (let i = 1; i <= 6; i++) line.push(mp(q, c, i / 6)); } else for (let i = 0; i <= 8; i++) line.push(mp(pts[0], pts[1], i / 8));
  const len = [0]; for (let i = 1; i < line.length; i++) len.push(len[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); const L = len[len.length - 1] || 1;
  const w = (t: number) => { let k = 0; while (k < prof.length - 2 && t > prof[k + 1][0]) k++; const [t0, w0] = prof[k], [t1, w1] = prof[k + 1], u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0))); return w0 + (w1 - w0) * u * u * (3 - 2 * u); };
  const side = (s: number) => line.map((p, i) => { const q = line[Math.min(i + 1, line.length - 1)], r = line[Math.max(i - 1, 0)], an = Math.atan2(q[1] - r[1], q[0] - r[0]), k = w(len[i] / L) * s; return [p[0] - Math.sin(an) * k, p[1] + Math.cos(an) * k] as P; });
  const l = side(1), r = side(-1).reverse(), fm = (p: P) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`, r1 = w(1), r0 = w(0); return `M${l.map(fm).join('L')}A${r1} ${r1} 0 0 0 ${fm(r[0])}L${r.map(fm).join('L')}A${r0} ${r0} 0 0 0 ${fm(l[0])}Z`;
}
const LEG = '#8A3F60', LEG_B = '#6B2E4A', LEG_H = '#A85A7C', TOP = '#E07FA3', TOP_B = '#C9668B', TOP_H = '#EFA3BE', SKIN = '#F2C09E', SKIN_B = '#DDA07F', HAIR = '#38211D';
const QUAD = ['birddog', 'donkey', 'chatvache', 'enfant', 'planche', 'pompes', 'nageuse', 'cobra', 'chien'];
const PL: C = [[0, 15.5], [0.18, 16.5], [0.47, 10.4], [0.6, 10.8], [0.72, 10.2], [0.95, 5.4], [1, 5.2]], PA: C = [[0, 7.6], [0.2, 7.8], [0.48, 5.6], [0.62, 6], [1, 3.9]];
export function draw(p: Pose, id: string) {
  const e = exercise(id), front = e.view === 'f', k = e.bend?.k ?? [0.001, 0.001], el = e.bend?.e ?? [0.001, 0.001], quad = QUAD.includes(id);
  const [hx, hy] = p.hip, [nx, ny] = p.neck, an = Math.atan2(ny - hy, nx - hx), fs = quad ? -1 : 1, px = -Math.sin(an) * fs, py = Math.cos(an) * fs, ux = Math.cos(an), uy = Math.sin(an);
  const hips: P[] = front ? [[hx - 11, hy], [hx + 11, hy]] : [[hx, hy], [hx, hy]], sh: P = [nx - ux * 13, ny - uy * 13];
  const shs: P[] = front ? [[sh[0] + px * -19, sh[1] + py * -19], [sh[0] + px * 19, sh[1] + py * 19]] : [sh, sh]; if (front) shs.sort((a, b) => a[0] - b[0]);
  const q = (a: P) => `${a[0].toFixed(1)} ${a[1].toFixed(1)}`;
  const leg = (i: number, far: boolean) => { const f = p.feet[i], kn = joint(hips[i], f, TH, SH, k[i]), a = Math.atan2(f[1] - kn[1], f[0] - kn[0]), lying = Math.abs(Math.cos(a)) > 0.8, floor = f[1] > 196 && !lying;
    const fa = floor ? (front ? (i ? 0.5 : Math.PI - 0.5) : 0) : quad ? a : ['pince', 'bug', 'pontmarche', 'ciseaux', 'enfant'].includes(id) ? a - 1.25 : front ? a + (i ? -0.35 : 0.35) : a - 0.9;
    const L = front ? 13 : 20, deg = (fa * 180) / Math.PI, flip = Math.cos(fa) < 0 ? -1 : 1;
    return <g key={'l' + i}><g transform={`translate(${q(f)}) rotate(${deg.toFixed(1)}) scale(1 ${flip})`}><path d={`M-6-4C-7 3-7 6-4 6.500H${L - 2}Q${L + 3} 6 ${L} 2.500C${L - 5} 0 7-1 4-6Z`} fill={far ? SKIN_B : SKIN} /></g><path d={tube([hips[i], kn, f], PL)} fill={far ? LEG_B : LEG} />{!far && <path d={tube([mp(hips[i], kn, 0.12), kn, mp(kn, f, 0.8)], [[0, 2], [0.3, 4.5], [0.6, 2.5], [1, 1]])} transform="translate(-1.500 -4)" fill={LEG_H} opacity=".5" />}</g>; };
  const arm = (i: number, far: boolean) => { const h = p.hands[i], ej = joint(shs[i], h, UA, FA, el[i]), m = mp(shs[i], ej, 0.42), palm = h[1] > 205 && !front, ha = palm ? (quad ? 180 : 0) : (Math.atan2(h[1] - ej[1], h[0] - ej[0]) * 180) / Math.PI, c = far ? SKIN_B : SKIN;
    return <g key={'a' + i}><path d={tube([shs[i], ej, h], PA)} fill={c} /><g transform={`translate(${q(h)}) rotate(${ha.toFixed(1)}) scale(1 ${palm && quad ? -1 : 1})`}><path d="M-3-4C3-6 11-4.500 13-1.500Q14 2 9 3.500C4 5-1 5-4 3.500Z" fill={c} /><path d="M1-3.500Q5-8 8-6.500" stroke={c} strokeWidth="3" strokeLinecap="round" fill="none" /></g><path d={tube([shs[i], m], [[0, 9], [0.6, 8.6], [1, 7.8]])} fill={far ? TOP_B : TOP} /></g>; };
  const at = (t: number, w: number): P => [hx + (nx - hx) * t + px * w, hy + (ny - hy) * t + py * w], cs = id === 'chatvache' ? -(p.head![1] - 142) * 0.6 : 0, bell = (t: number) => cs * Math.exp(-(((t - 0.5) / 0.3) ** 2));
  const F: C = front ? [[-0.12, 19], [0.06, 23], [0.4, 14], [0.7, 17.5], [0.9, 20], [1, 7]] : [[-0.12, 10], [0.1, 12.5], [0.4, 10], [0.66, 16.5], [0.86, 12], [1, 6.5]], K: C = front ? F : [[-0.12, 15], [0.05, 18.5], [0.38, 9.5], [0.68, 13.5], [0.88, 12], [1, 6.5]];
  const wid = (c: C, t: number) => { let i = 0; while (i < c.length - 2 && t > c[i + 1][0]) i++; const u = (t - c[i][0]) / (c[i + 1][0] - c[i][0]); return c[i][1] + (c[i + 1][1] - c[i][1]) * u * u * (3 - 2 * u); };
  const body = (t0: number, t1: number) => { const n = 14, l: P[] = [], r: P[] = []; for (let i = 0; i <= n; i++) { const t = t0 + ((t1 - t0) * i) / n; l.push(at(t, wid(F, t) + bell(t))); r.unshift(at(t, -wid(K, t) + bell(t))); } return `M${[...l, ...r].map(q).join('L')}Z`; };
  const [x, y] = p.head!, deg = ((Math.atan2(y - ny, x - nx) + Math.PI / 2) * 180) / Math.PI, flip = quad ? -1 : 1;
  const head = <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(1)}) scale(${1.1 * flip} 1.1)`}>
    {front ? <><circle cy="-21" r="8" fill={HAIR} /><path d="M-12-4C-13 9-7 16 0 16S13 9 12-4C11-14-11-14-12-4Z" fill={SKIN} /><path d="M-13.500 3C-16-10-9-17 0-17S16-10 13.500 3C12-4 8-8 1-10C-6-8-11-4-13.500 3Z" fill={HAIR} /><path d="M-8-1.500q3-2 5.500 0M2.500-1.500q3-2 5.500 0" stroke={HAIR} strokeWidth="1.300" fill="none" strokeLinecap="round" /><circle cx="-5.200" cy="2" r="1.500" fill="#3a231f" /><circle cx="5.200" cy="2" r="1.500" fill="#3a231f" /><path d="M-3.800 9q3.800 3.400 7.600 0" stroke="#C2475F" strokeWidth="1.800" fill="none" strokeLinecap="round" /><circle cx="-8" cy="6" r="2.300" fill="#EF8E8E" opacity=".45" /><circle cx="8" cy="6" r="2.300" fill="#EF8E8E" opacity=".45" /></>
      : <><circle cx="-14.500" cy="-10" r="8.200" fill={HAIR} /><path d="M-8-12C2-17 11-12 12-4L15.200 1.800Q15 3.200 12.800 3.400L13 5.500 12.200 7.500Q12.500 11.500 7.500 12C2 13-8 12-9.500 4Z" fill={SKIN} /><path d="M12.200-7C9-18-8-18.500-13-8C-15.500 0-13 7.500-7.500 10C-7 4-5 0-1-2C4-3.500 9-4.500 12.200-7Z" fill={HAIR} /><path d="M6-3.500q2.800-1.600 4.800.2" stroke={HAIR} strokeWidth="1.300" fill="none" strokeLinecap="round" /><circle cx="8.600" cy=".4" r="1.350" fill="#3a231f" /><path d="M9 7.700q2 1.200 3.600-.4" stroke="#C2475F" strokeWidth="1.700" fill="none" strokeLinecap="round" /><path d="M-2.500.5q-3 .5-2.300 3.500t3.300 1.800" fill={SKIN_B} /><circle cx="5.500" cy="5.300" r="2.200" fill="#EF8E8E" opacity=".5" /></>}</g>;
  return <g strokeLinejoin="round">
    {front ? <>{leg(0, false)}{leg(1, false)}</> : <>{arm(1, true)}{leg(1, true)}</>}
    <path d={tube([mp(p.neck, p.hip, 0.06), mp(p.neck, p.head!, 0.6)], [[0, 7], [1, 6]])} fill={SKIN_B} />
    <path d={body(0.3, 1)} fill={SKIN} /><path d={body(0.47, 0.955)} fill={TOP} /><path d={body(-0.12, 0.37)} fill={LEG} />{!front && <path d={`M${q(at(0.52, 3 + bell(0.5)))}Q${q(at(0.68, 11))} ${q(at(0.84, 5))}`} stroke={TOP_H} strokeWidth="4" strokeLinecap="round" fill="none" opacity=".7" />}<path d={`M${q(at(0.37, wid(F, 0.37) + bell(0.37)))}L${q(at(0.37, -wid(K, 0.37) + bell(0.37)))}`} stroke={LEG_B} strokeWidth="2.200" />
    {front ? null : leg(0, false)}{head}{front ? <>{arm(0, false)}{arm(1, false)}</> : arm(0, false)}
    {e.gear && [0, 1].map((i) => (i && !front && id !== 'biceps' ? null : <g key={i} opacity={i ? 0.6 : 1} transform={`translate(${p.hands[i][0] + 5} ${p.hands[i][1]})`}><rect x="-3" y="-13" width="6" height="26" rx="3" fill="#6c5a78" /><rect x="-8.500" y="-20" width="17" height="11" rx="4" fill="#8B62B8" /><rect x="-8.500" y="9" width="17" height="11" rx="4" fill="#8B62B8" /></g>))}
  </g>;
}
/** Cadre serré autour de tout le mouvement : la silhouette occupe la place disponible. */
function frameBox(id: string): [number, number, number, number] {
  const e = exercise(id); let x0 = 999, x1 = -999, y0 = 999; for (const p of e.frames) { const n = e.bend?.k ?? [1, 1]; const pts: [P, number][] = [[p.head!, 25], [p.hip, 20], ...p.hands.map((h) => [h, 17] as [P, number]), ...p.feet.map((h) => [h, 22] as [P, number]), ...p.feet.map((f, i) => [joint(p.hip, f, TH, SH, n[i]), 16] as [P, number])]; for (const [c, r] of pts) { x0 = Math.min(x0, c[0] - r); x1 = Math.max(x1, c[0] + r); y0 = Math.min(y0, c[1] - r); } }
  if (id === 'chaise') x0 = Math.min(x0, 122); const w = Math.max(x1 - x0, 180), cx = (x0 + x1) / 2; return [cx - w / 2 - 6, y0 - 4, w + 12, 236 - y0 + 4];
}
/** Flèche du geste : suit l'extrémité qui se déplace le plus vers la pose suivante. */
function Arrow({ id, i }: { id: string; i: number }) {
  const f = exercise(id).frames, a = f[i % f.length], b = f[(i + 1) % f.length], c: [P, P][] = [[a.hip, b.hip], [a.head!, b.head!], [a.hands[0], b.hands[0]], [a.hands[1], b.hands[1]], [a.feet[0], b.feet[0]], [a.feet[1], b.feet[1]]]; const [s, t] = c.sort((x, y) => Math.hypot(y[1][0] - y[0][0], y[1][1] - y[0][1]) - Math.hypot(x[1][0] - x[0][0], x[1][1] - x[0][1]))[0], d = Math.hypot(t[0] - s[0], t[1] - s[1]); if (d < 22) return null;
  const an = Math.atan2(t[1] - s[1], t[0] - s[0]), m: P = [(s[0] + t[0]) / 2 + Math.sin(an) * d * 0.22, (s[1] + t[1]) / 2 - Math.cos(an) * d * 0.22], ea = Math.atan2(t[1] - m[1], t[0] - m[0]), h = (o: number) => `${(t[0] - Math.cos(ea + o) * 12).toFixed(1)} ${(t[1] - Math.sin(ea + o) * 12).toFixed(1)}`;
  return <path d={`M${s[0]} ${s[1]}Q${m[0].toFixed(1)} ${m[1].toFixed(1)} ${t[0]} ${t[1]}M${h(0.5)}L${t[0]} ${t[1]}L${h(-0.5)}`} fill="none" stroke="#7A3FB8" strokeWidth="4.500" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="0" opacity=".55" />;
}
export function frameAt(id: string, t: number): Pose {
  const e = exercise(id), n = e.frames.length, u = (t / e.period % 1) * n, i = Math.floor(u), f = u - i;
  const s = Math.min(1, Math.max(0, (f - 0.08) / 0.84)), k = s * s * (3 - 2 * s); return lerp(e.frames[i % n], e.frames[(i + 1) % n], k);
}
/** Buste animé pour les gestes du visage et du cou, de profil ou de face. */
function Face({ id, t }: { id: string; t: number }) {
  const e = exercise(id), { view, frames } = e.face!, n = frames.length, u = ((t / e.period) % 1) * n, i = Math.floor(u), s = Math.min(1, Math.max(0, (u - i - 0.15) / 0.5)), k = s * s * (3 - 2 * s), a = frames[i % n], b = frames[(i + 1) % n], v = (x: keyof FacePose) => mix(a[x] ?? 0, b[x] ?? 0, k);
  const tx = v('tx'), rot = v('rot'), o = v('o'), jaw = v('jaw'), wide = v('wide'), press = v('press'), turn = v('turn'), zone = v('zone');
  const lips = '#c4626f', line = '#5a3a33';
  if (view === 'f') return <svg className="figure" viewBox="0 0 300 240" role="img" aria-label={`Démonstration : ${e.name}`}><path d="M28 240C32 200 66 188 112 180H188C234 188 268 200 272 240Z" fill={TOP} /><path d="M112 180Q150 212 188 180L180 172H120Z" fill={SKIN} /><path d={`M${126 + rot * 0.25} 130L124 184Q150 204 176 184L${174 + rot * 0.25} 130Z`} fill={SKIN_B} />
    <g transform={`rotate(${rot} 150 165)`}><circle cx="150" cy="14" r="20" fill={HAIR} /><ellipse cx="150" cy="86" rx="51" ry="62" fill={SKIN} /><path d={`M96 92C88 40 112 20 150 20S212 40 204 92C196 70 178 54 ${150 + turn * 14} 52C122 54 104 70 96 92Z`} fill={HAIR} />
      <g transform={`translate(${turn * 24} 0) translate(150 0) scale(${1 - Math.abs(turn) * 0.16} 1) translate(-150 0)`} fill="none" strokeLinecap="round"><path d="M118 74q10-6 20 0M162 74q10-6 20 0" stroke={HAIR} strokeWidth="3.4" /><path d="M120 86q9 7 18 0M162 86q9 7 18 0" stroke={line} strokeWidth="3.2" /><path d="M150 88v14q-5 4 1 5" stroke={SKIN_B} strokeWidth="3.4" /><g opacity={0.45 * (1 - Math.abs(turn))} fill="#F2A79C"><circle cx="116" cy="106" r="9" /><circle cx="184" cy="106" r="9" /></g>
        <ellipse cx="150" cy="124" rx={14 - o * 5 + wide * 8} ry={3 + o * 9 + wide * 2.5} fill={o + wide > 0.25 ? '#8d3b48' : lips} stroke={lips} strokeWidth="4" />{wide > 0.4 && <path d={`M${134 - wide * 3} 123h${32 + wide * 6}`} stroke="#fff" strokeWidth="4" />}</g></g></svg>;
  return <svg className="figure" viewBox="0 0 300 240" role="img" aria-label={`Démonstration : ${e.name}`}><path d="M44 240C48 206 78 192 116 184H168C200 194 214 210 216 240Z" fill={TOP} />
    <path d={`M${108 + tx * 0.6} 120L112 188Q140 206 168 190L${166 + tx * 0.8 + rot * 0.1} 142L${150 + tx} 112Z`} fill={SKIN_B} /><path d={`M${163 + tx * 0.8 + rot * 0.1} 146Q158 168 163 186`} stroke="#E0448A" strokeWidth="9" strokeLinecap="round" fill="none" opacity={zone * 0.55} />
    <g transform={`translate(${tx} 0) rotate(${rot} 128 134)`}><circle cx="70" cy="48" r="25" fill={HAIR} />
      <g transform={`rotate(${jaw * 11} 122 104)`}><path d="M116 96L186 116C190 124 186 130 184 132C184 142 176 146 162 147C140 148 116 136 110 116Z" fill={SKIN} /><path d="M126 137Q150 148 170 146" stroke="#E0448A" strokeWidth="8" strokeLinecap="round" fill="none" opacity={zone * 0.55} /></g>
      <path d="M104 40C150 18 184 40 185 72L198 96C199 102 194 104 188 104L189 112C190 118 184 119 178 119L118 120C104 116 96 92 98 70Z" fill={SKIN} /><path d="M184 58C168 18 90 16 76 66C68 100 82 128 106 134C108 112 116 98 128 90C152 84 170 74 184 58Z" fill={HAIR} /><path d="M158 74q9-7 18-1" stroke={HAIR} strokeWidth="3.4" fill="none" strokeLinecap="round" /><path d="M160 85q8 7 16 1" stroke={line} strokeWidth="3.2" fill="none" strokeLinecap="round" /><path d="M126 96q-10 1-8 12t12 8" fill={SKIN_B} />{press > 0 && <path d={`M146 ${128 - press * 8}Q164 ${116 - press * 12} 178 ${122 - press * 8}`} stroke="#E78AA0" strokeWidth="9" strokeLinecap="round" fill="none" opacity={0.35 + press * 0.65} />}<circle cx="164" cy="104" r="9" fill="#F2A79C" opacity=".45" />
      <path d={`M${171 - o * 1} ${116 + o * 3}Q${181 + o * 7} ${124 - o * 10} ${189 + o * 10} ${118 + o}`} stroke={lips} strokeWidth={4 + o * 5} strokeLinecap="round" fill="none" /></g>
    {v('fist') > 0 && <g><path d="M206 240Q200 196 170 170" stroke={SKIN_B} strokeWidth="25" strokeLinecap="round" fill="none" /><rect x="140" y={148 + jaw * 6} width="44" height="33" rx="14" fill={SKIN} stroke={SKIN_B} strokeWidth="2.500" /><path d={`M152 ${151 + jaw * 6}v13M163 ${151 + jaw * 6}v13M173 ${152 + jaw * 6}v12`} stroke={SKIN_B} strokeWidth="2.500" /></g>}
    {Math.abs(b.tx ?? 0) > 1 && <path d="M250 96h-32m11-10-11 10 11 10" stroke="#C4266A" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.35 + k * 0.5} />}</svg>;
}
export function Figure({ id, playing = true, still = false, at }: { id: string; playing?: boolean; still?: boolean; at?: number }) {
  const e = exercise(id), n = e.face ? e.face.frames.length : e.frames.length, [t, setT] = useState((e.period / n) * 0.95), last = useRef(0), now = at === undefined ? t : (e.period / n) * at;
  useEffect(() => { if (!playing || still || at !== undefined) return; let r = 0; last.current = 0; const f = (n: number) => { if (last.current) setT((x) => x + Math.min(0.1, (n - last.current) / 1000)); last.current = n; r = requestAnimationFrame(f); }; r = requestAnimationFrame(f); return () => cancelAnimationFrame(r); }, [playing, still, id, at]);
  if (e.face) return <Face id={id} t={now} />;
  const [x, y, w, h] = frameBox(id);
  return <svg className="figure" viewBox={`${x.toFixed(0)} ${y.toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}`} role="img" aria-label={`Démonstration : ${e.name}`}>
    <ellipse cx={x + w / 2} cy="230" rx={w * 0.46} ry="5" fill="#C9A4CF" opacity=".5" /><rect x={x + 5} y="219" width={w - 10} height="10" rx="5" fill="#A78BCB" /><rect x={x + 5} y="219" width={w - 10} height="4" rx="2" fill="#C5B0E2" />
    {id === 'chaise' && <rect x="126" y={y + 4} width="13" height={216 - y} rx="4" fill="#DCC5E6" />}
    {draw(frameAt(id, now), id)}{(playing || at !== undefined) && <Arrow id={id} i={Math.floor(((now / e.period) % 1) * n)} />}
  </svg>;
}
