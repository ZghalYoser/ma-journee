import { fmtH } from '@shared/dates.ts';
/** Le compagnon ne devine rien : il lit la journée déjà enregistrée et choisit une phrase écrite à l'avance. Jamais de reproche, jamais de rappel pendant le sommeil. */
export type Humeur = 'content' | 'dort' | 'joie';
export interface Mot { t: string; h: Humeur; a?: { l: string; r: string } }
export interface Etat { min: number; date: string; dort: boolean; travail: { a: number; b: number } | null; repos: boolean; sortDeNuit: boolean; horaire: boolean; prochain: { t: string; min: number | null; r: string | null } | null; faits: number; demainTravail: boolean; tenuePrete: boolean; tenueChoisie: boolean; todo: number }
export const salut = (min: number, nom: string) => `${min >= 300 && min < 1080 ? 'Coucou' : 'Bonsoir'}${nom ? ' ' + nom : ''}.`;
export function motDuMoment(e: Etat): Mot {
  if (e.dort) return { t: 'C’est l’heure de te reposer. Je garde tout pour plus tard.', h: 'dort' };
  if (e.sortDeNuit) return { t: 'Tu sors d’une nuit. Repose-toi d’abord, le reste attendra.', h: 'dort' };
  if (e.travail && e.min >= e.travail.a && e.min < e.travail.b) return { t: `Tu travailles jusqu’à ${fmtH(e.travail.b % 1440)}. Bon courage, on se retrouve après.`, h: 'content' };
  if (!e.horaire) return { t: 'Je ne connais pas encore ton horaire d’aujourd’hui. Tu me le donnes ?', h: 'content', a: { l: 'Donner mon horaire', r: `/planning/shift?d=${e.date}` } };
  if (e.min >= 1080 && e.demainTravail && e.tenuePrete && !e.tenueChoisie) return { t: 'J’ai une idée de tenue pour demain. On regarde ?', h: 'joie', a: { l: 'Voir ma tenue', r: '/rituels/elegance' } };
  if (e.travail && e.min < e.travail.a && e.travail.a - e.min <= 120) return { t: `Tu commences à ${fmtH(e.travail.a)}. Prépare-toi tranquillement.`, h: 'content' };
  if (e.prochain) return { t: `${e.faits ? `Déjà ${e.faits} chose${e.faits > 1 ? 's' : ''} de faite${e.faits > 1 ? 's' : ''}, bravo. ` : ''}${e.prochain.min === null ? 'Quand tu veux' : `À ${fmtH(e.prochain.min)}`}\u00a0: ${e.prochain.t}.`, h: e.faits ? 'joie' : 'content', a: e.prochain.r ? { l: 'On y va', r: e.prochain.r } : undefined };
  if (e.todo) return { t: `Il reste ${e.todo} chose${e.todo > 1 ? 's' : ''} dans ta liste, si tu as envie.`, h: 'content' };
  return { t: e.repos ? 'Rien d’autre aujourd’hui. Profite de ton repos.' : 'Rien d’autre de prévu. Ce temps est à toi.', h: 'joie' };
}
export const PRESENTATIONS: Record<string, string> = {
  moi: 'Ici, tu prends soin de toi : sport, beauté, douaa et bien-être. En haut, ce qui est prévu pour toi aujourd’hui.',
  cuisine: 'Ici, tout ce qui se mange. Garde tes idées, puis le menu, le stock et les courses se suivent.',
  dressing: 'Ici, ce que tu portes. Ajoute tes vêtements, et je compose ta tenue de demain avec.',
};
/** Pour retrouver n'importe quoi en un geste. */
export const OU: [string, string, string][] = [['calendrier', 'Mes horaires de travail', '/planning/mois'], ['liste', 'Ma liste à faire', '/?ajouter=todo'], ['tenue', 'Mes vêtements', '/rituels/dressing'], ['chariot', 'Mes courses', '/cuisine/courses'], ['marmite', 'Mon menu de la semaine', '/cuisine/menu'], ['motivation', 'Ma motivation', '/rituels/motivation'], ['sparkles', 'Le bilan de ma semaine', '/bilan'], ['pousse', 'Mon jardin', '/jardin'], ['coeur', 'Mes favoris', '/profil/favoris'], ['cloche', 'Mes rappels', '/profil/notifications'], ['image', 'Changer les images', '/profil/images']];
