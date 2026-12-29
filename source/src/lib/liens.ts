/** Liens collés par la propriétaire : Instagram, YouTube, TikTok ou n'importe quel site. */
export interface Lien { url: string; site: string; icon: string }
/** Retrouve le premier lien web d'un texte partagé (« Regarde ce reel https://… »). Seuls http et https sont acceptés. */
export function lireLien(t?: string | null): Lien | null {
  const s = (t ?? '').trim(), m = s.match(/https?:\/\/[^\s<>"']+/i)?.[0] ?? (/^(www\.|m\.)?[\w-]+(\.[\w-]+)*\.[a-z]{2,}\/\S*$/i.test(s) ? `https://${s}` : null); if (!m) return null;
  let u: URL; try { u = new URL(m.replace(/[),.;!]+$/, '')); } catch { return null; }
  if (u.href.length > 600) return null;
  const h = u.hostname.replace(/^(www|m)\./, ''), est = (d: string) => h === d || h.endsWith('.' + d);
  const [site, icon] = est('instagram.com') ? ['Instagram', 'camera'] : est('youtube.com') || est('youtu.be') ? ['YouTube', 'video'] : est('tiktok.com') ? ['TikTok', 'video'] : est('pinterest.com') || est('pinterest.fr') || est('pin.it') ? ['Pinterest', 'image'] : est('facebook.com') || est('fb.watch') ? ['Facebook', 'image'] : [h, 'lien'];
  return { url: u.href, site, icon };
}
/** Miniature publique d'une vidéo YouTube. Une chaîne ou un autre site n'en a pas : null. */
export function miniature(t?: string | null): string | null {
  const l = lireLien(t); if (l?.site !== 'YouTube') return null;
  const u = new URL(l.url), id = u.hostname.endsWith('youtu.be') ? u.pathname.slice(1).split('/')[0] : u.searchParams.get('v') ?? u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
  return id && /^[\w-]{11}$/.test(id) ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}
