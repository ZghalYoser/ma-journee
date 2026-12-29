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
    const tx = onFloor ? 15 * dir : Math.cos(a) * 5 - (['birddog', 'donkey', 'enfant', 'chatvache', 'planche', 'pompes', 'nageuse', 'cobra', 'chien'].includes(id) ? -Math.cos(a) * 9 : Math.sin(a) * -0), ty = onFloor ? 3 : ['pince', 'bug', 'pontmarche'].includes(id) ? -14 : Math.sin(a) * 12;
    return <g key={'l' + i}><path d={limb(ank, [ank[0] + tx * 0.5, ank[1] + ty * 0.5], [ank[0] + tx, ank[1] + ty], 5, 5, 3.6)} fill={skin} /><path d={limb(hips[i], kn, ank, 14, 9.5, 5.6)} fill={back ? LEG_B : LEG} /></g>; };
  const arm = (i: number, back: boolean) => { const h = p.hands[i], ej = joint(shs[i], h, UA, FA, el[i]), m: P = [mix(shs[i][0], ej[0], 0.45), mix(shs[i][1], ej[1], 0.45)];
    return <g key={'a' + i}><path d={limb(shs[i], ej, h, 6.6, 5.2, 3.7)} fill={back ? SKIN_B : SKIN} /><circle cx={h[0]} cy={h[1]} r="4.8" fill={back ? SKIN_B : SKIN} /><path d={limb(shs[i], m, m, 7.8, 6.8, 6.6)} fill={back ? '#9C5C74' : TOP} /></g>; };
  const at = (t: number, w: number): P => [hx + (nx - hx) * t + px * w, hy + (ny - hy) * t + py * w];
  const q = (a: P) => `${a[0].toFixed(1)} ${a[1].toFixed(1)}`, W = front ? 1.15 : 1;
  const cs = id === 'chatvache' ? (p.head![1] - 142) * 0.6 * (py < 0 ? 1 : -1) : 0; // dos rond : la ligne médiane se courbe avec la tête
  const torso = `M${q(at(-0.1, -11 * W))}C${q(at(0.14, -17 * W + cs * 0.5))} ${q(at(0.34, -9.5 * W + cs))} ${q(at(0.5, -10.5 * W + cs))}C${q(at(0.66, -14 * W + cs))} ${q(at(0.86, -15 * W + cs * 0.3))} ${q(at(0.97, -9 * W))}L${q(at(0.97, 9 * W))}C${q(at(0.86, 15 * W + cs * 0.3))} ${q(at(0.66, 14 * W + cs))} ${q(at(0.5, 10.5 * W + cs))}C${q(at(0.34, 9.5 * W + cs))} ${q(at(0.14, 17 * W + cs * 0.5))} ${q(at(-0.1, 11 * W))}Z`;
  const [x, y] = p.head!, ha = Math.atan2(y - ny, x - nx) + Math.PI / 2, deg = (ha * 180) / Math.PI, quad = ['birddog', 'donkey', 'chatvache', 'enfant', 'planche', 'pompes', 'nageuse', 'cobra', 'chien'].includes(id);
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
export function Figure({ id, playing = true, still = false }: { id: string; playing?: boolean; still?: boolean }) {
  const e = exercise(id), [t, setT] = useState((e.period / (e.face ? e.face.frames.length : e.frames.length)) * 0.95), last = useRef(0);
  useEffect(() => { if (!playing || still) return; let r = 0; last.current = 0; const f = (n: number) => { if (last.current) setT((x) => x + Math.min(0.1, (n - last.current) / 1000)); last.current = n; r = requestAnimationFrame(f); }; r = requestAnimationFrame(f); return () => cancelAnimationFrame(r); }, [playing, still, id]);
  if (e.face) return <Face id={id} t={t} />;
  return <svg className="figure" viewBox={e.flat ? '30 -38 340 276' : '30 66 340 172'} role="img" aria-label={`Démonstration : ${e.name}`}>
    <ellipse cx="200" cy="226" rx="165" ry="7" fill="#E9C9E2" opacity=".55" />
    <rect x={e.flat ? 70 : 46} y="219" width={e.flat ? 260 : 312} height="9" rx="4.500" fill="#C3AEDD" /><rect x={e.flat ? 70 : 46} y="219" width={e.flat ? 260 : 312} height="3.500" rx="1.700" fill="#D8C9EC" />
    {id === 'chaise' && <rect x="128" y="10" width="12" height="210" rx="4" fill="#E7D3EE" />}
    {draw(frameAt(id, t), id)}
  </svg>;
}
