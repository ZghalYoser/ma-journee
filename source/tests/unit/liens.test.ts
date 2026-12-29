import { expect, test } from 'vitest';
import { lireLien, miniature } from '../../src/lib/liens.ts';
test('reconnaît les sites, même dans un texte partagé', () => {
  expect(lireLien('Regarde ce reel ! https://www.instagram.com/reel/AbC123/?igsh=xyz')).toMatchObject({ site: 'Instagram', url: 'https://www.instagram.com/reel/AbC123/?igsh=xyz' });
  expect(lireLien('https://youtube.com/@cuisine')?.site).toBe('YouTube'); expect(lireLien('instagram.com/p/abc/')?.site).toBe('Instagram'); expect(lireLien('https://vm.tiktok.com/Zx/')?.site).toBe('TikTok');
  expect(lireLien('https://www.marmiton.org/r/1')?.site).toBe('marmiton.org'); expect(lireLien('https://fauxinstagram.com/x')?.site).toBe('fauxinstagram.com');
});
test('refuse ce qui n’est pas un lien web', () => { for (const x of ['', 'couscous', 'javascript:alert(1)', 'data:text/html,x', null]) expect(lireLien(x)).toBeNull(); });
test('miniature : vidéos YouTube seulement', () => {
  const w = 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg';
  for (const x of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3', 'https://youtu.be/dQw4w9WgXcQ?si=a', 'https://youtube.com/shorts/dQw4w9WgXcQ', 'https://m.youtube.com/watch?v=dQw4w9WgXcQ']) expect(miniature(x)).toBe(w);
  for (const x of ['https://youtube.com/@cuisine', 'https://www.instagram.com/reel/AbC/', 'https://youtu.be/../x']) expect(miniature(x)).toBeNull();
});
