import type { Shift, ShiftKind } from '@shared/planning.ts';
export const makeShift = (date: string, kind: ShiftKind, h: [string, string]): Shift => ({ date, kind, starts: kind === 'repos' ? null : h[0], ends: kind === 'repos' ? null : h[1] });
const CODES: Record<string, ShiftKind> = { M: 'matin', MAT: 'matin', MATIN: 'matin', A: 'apresmidi', AM: 'apresmidi', APM: 'apresmidi', S: 'apresmidi', SOIR: 'apresmidi', APRESMIDI: 'apresmidi', N: 'nuit', NUIT: 'nuit', R: 'repos', RH: 'repos', RTT: 'repos', OFF: 'repos', CP: 'repos', REPOS: 'repos', CONGE: 'repos' };
export interface Read { kind: ShiftKind | null; raw: string; sure: boolean; starts?: string; ends?: string }
/** Interprète le texte d'une case. Tout ce qui n'est pas net est signalé, jamais deviné en silence. */
export function parseCell(raw: string, conf: number, codes: Record<string, ShiftKind> = {}): Read {
  const text = raw.replace(/\s+/g, ' ').trim(), k = text.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), key = k.replace(/[^A-Z0-9]/g, '');
  const c = codes[k] ?? codes[key] ?? CODES[key]; if (c) return { kind: c, raw: text, sure: conf >= 70 };
  const t = k.match(/(\d{1,2})\s*[H:.]?\s*(\d{2})?\s*(?:[-–—\/A]|\s)+\s*(\d{1,2})\s*[H:.]?\s*(\d{2})?/);
  if (t && +t[1] < 24 && +t[3] <= 24) { const f = (h: string, m?: string) => `${String(+h % 24).padStart(2, '0')}:${m ?? '00'}`, a = f(t[1], t[2]), b = f(t[3], t[4]), S: Record<string, ShiftKind> = { '07:00-14:00': 'matin', '14:00-21:00': 'apresmidi', '21:00-07:00': 'nuit', '21:00-07:30': 'nuit' }; if (a !== b && +a.slice(3) < 60 && +b.slice(3) < 60) { const kind = S[`${a}-${b}`]; return { kind: kind ?? 'autre', raw: text, sure: !!kind && conf >= 70, starts: a, ends: b }; } }
  return { kind: null, raw: text, sure: false };
}
/** Lecture locale : seule la bande choisie est découpée en cases, puis lue avec Tesseract sur l'appareil. */
export async function readShift(im: HTMLImageElement, b: { x: number; y: number; w: number; h: number }, n: number, codes: Record<string, ShiftKind>, tick: (i: number) => void): Promise<Read[]> {
  const { createWorker, PSM } = await import('tesseract.js'), base = new URL('./ocr/', document.baseURI).href;
  const w = await createWorker('fra', 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base, gzip: true, workerBlobURL: false });
  try {
    await w.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE }); const out: Read[] = [], W = im.naturalWidth, H = im.naturalHeight, cw = (b.w * W) / n, ch = b.h * H;
    for (let i = 0; i < n; i++) {
      tick(i + 1); const mx = cw * 0.07, my = ch * 0.09, sw = cw - 2 * mx, sh = ch - 2 * my, k = Math.max(1, 64 / sh), c = document.createElement('canvas'), p = 24; c.width = Math.round(sw * k) + 2 * p; c.height = Math.round(sh * k) + 2 * p;
      const g = c.getContext('2d', { willReadFrequently: true })!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, b.x * W + i * cw + mx, b.y * H + my, sw, sh, p, p, sw * k, sh * k); binarize(g, p, c.width - 2 * p, c.height - 2 * p);
      const { data } = await w.recognize(c); out.push(parseCell(data.text, data.confidence, codes)); c.width = 0;
    }
    return out;
  } finally { await w.terminate(); }
}
/** Texte noir sur fond blanc quel que soit le fond coloré de la case (seuil d'Otsu). */
function binarize(g: CanvasRenderingContext2D, p: number, w: number, h: number) {
  const d = g.getImageData(p, p, w, h), a = d.data, H = new Array(256).fill(0), L = new Uint8Array(w * h); for (let i = 0; i < L.length; i++) H[(L[i] = (a[i * 4] * 77 + a[i * 4 + 1] * 150 + a[i * 4 + 2] * 29) >> 8)]++;
  let s = 0, sB = 0, wB = 0, best = 0, th = 127; H.forEach((v, i) => (s += i * v)); for (let i = 0; i < 256; i++) { wB += H[i]; if (!wB) continue; const wF = L.length - wB; if (!wF) break; sB += i * H[i]; const m = sB / wB - (s - sB) / wF, v = wB * wF * m * m; if (v > best) { best = v; th = i; } }
  let lo = 0, nl = 0, hi = 0, nh = 0; for (const v of L) if (v <= th) { lo += v; nl++; } else { hi += v; nh++; } const flat = !nl || !nh || hi / nh - lo / nl < 45, inv = nl > nh;
  for (let i = 0; i < L.length; i++) { const v = flat ? 255 : (L[i] <= th) !== inv ? 0 : 255; a[i * 4] = a[i * 4 + 1] = a[i * 4 + 2] = v; } g.putImageData(d, p, p);
}
