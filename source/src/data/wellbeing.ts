export const AFFIRMATIONS = ['Je prends du temps pour moi.', 'Je mérite cette pause.', 'J’avance à mon rythme.', 'Je me parle avec douceur.', 'Je fais de mon mieux, et c’est assez.', 'J’ai le droit de ralentir.', 'Ma douceur est une force.', 'Je choisis ce qui me fait du bien.', 'Chaque petit pas compte.', 'Je suis fière du chemin parcouru.', 'Je respire, tout va bien.', 'Je prends soin de moi avec tendresse.', 'J’ai de belles idées à offrir.', 'Je peux dire non avec calme.', 'Aujourd’hui, je m’accorde de la joie.', 'Je n’ai rien à prouver.', 'Mon repos a de la valeur.', 'Je garde le meilleur de ma journée.', 'Je me fais confiance.', 'La beauté est dans les petits instants.', 'Je suis à ma place.'];
/** Phrases d'encouragement : jamais de reproche, de comparaison ni de promesse sur le corps. */
export const MOTIVATION = ['Commence petit. Deux minutes, c’est déjà commencer.', 'Tu ne le fais pas pour changer, tu le fais pour te sentir bien.', 'Après, tu seras contente d’y être allée.', 'Ton énergie revient en bougeant.', 'Une séance douce compte autant qu’une grande.', 'Tu es plus forte que ce matin.', 'Mets ta musique préférée et lance-toi.', 'Dix minutes pour toi, le reste peut attendre.', 'Ton corps te porte chaque jour. Offre-lui ce moment.', 'Pas besoin d’être parfaite, juste d’être là.', 'La régularité, c’est revenir, même après une pause.', 'Respire, souris, bouge.', 'Chaque mouvement est un cadeau à celle que tu seras demain.', 'Tu peux faire moins, tu peux faire doucement, tu peux le faire.'];
export const CHEERS = ['Très bien, continue comme ça.', 'Beau travail, relâche les épaules.', 'Tu y es, respire.', 'Bravo, encore un petit effort.', 'C’est fort, ce que tu fais.', 'Doucement, à ton rythme.'];
export const daily = <T,>(list: T[], iso: string, salt = 0): T => list[(Math.floor(Date.parse(iso + 'T00:00:00Z') / 864e5) + salt) % list.length];
export type Mood = 'sortir' | 'cocooning' | 'deco';
export interface Idea { id: string; title: string; mood: Mood; minutes: number; cost: 'gratuit' | 'petit'; img: string; text: string }
export const IDEAS: Idea[] = [
  { id: 'balade', title: 'Balade en bord de mer', mood: 'sortir', minutes: 30, cost: 'gratuit', img: 'balade', text: 'Marche sans but, le long de l’eau. Laisse ton téléphone dans ton sac un moment.' },
  { id: 'bouquet', title: 'Bouquet de fleurs', mood: 'deco', minutes: 15, cost: 'petit', img: 'bouquet', text: 'Choisis quelques fleurs que tu aimes et trouve-leur la plus jolie place chez toi.' },
  { id: 'lecture', title: 'Pause lecture', mood: 'cocooning', minutes: 15, cost: 'gratuit', img: 'lecture', text: 'Quelques pages, une boisson chaude, et rien d’autre à faire.' },
  { id: 'cosy', title: 'Coin cosy', mood: 'deco', minutes: 15, cost: 'gratuit', img: 'cosy', text: 'Un coussin, un plaid, une lumière douce : compose un coin rien que pour toi.' },
  { id: 'the', title: 'Un thé en terrasse', mood: 'cocooning', minutes: 15, cost: 'gratuit', img: 'the', text: 'Installe-toi près d’une fenêtre ou dehors, et savoure ton thé lentement.' },
  { id: 'cafe', title: 'Un café au soleil', mood: 'sortir', minutes: 30, cost: 'petit', img: 'cafe', text: 'Trouve une terrasse au soleil et prends le temps de regarder autour de toi.' },
  { id: 'coin-lecture', title: 'Décore ton coin lecture', mood: 'deco', minutes: 30, cost: 'gratuit', img: 'coin-lecture', text: 'Rassemble quelques livres, un vase et une petite lampe.' },
  { id: 'cocooning', title: 'Soirée cocooning', mood: 'cocooning', minutes: 60, cost: 'gratuit', img: 'cocooning', text: 'Un plaid, une bougie, un film ou de la musique douce.' },
  { id: 'bougie', title: 'Cinq minutes de calme', mood: 'cocooning', minutes: 5, cost: 'gratuit', img: 'bienetre', text: 'Allume une bougie, pose les épaules et respire tranquillement.' },
  { id: 'jasmin', title: 'Une fleur près de la fenêtre', mood: 'deco', minutes: 5, cost: 'petit', img: 'jasmin', text: 'Une seule tige dans un petit vase suffit à changer une pièce.' },
];
export interface Outfit { id: string; title: string; photo: string; warmth: 'froid' | 'doux' | 'chaud'; pieces: string }
export const OUTFITS: Outfit[] = [
  { id: 'tenue-1', title: 'Manteau camel et maille', photo: 'tenue-1', warmth: 'froid', pieces: 'Manteau camel, pull torsadé, pantalon à pinces, mocassins, sac, écharpe' },
  { id: 'tenue-2', title: 'Camel et bordeaux', photo: 'tenue-2', warmth: 'froid', pieces: 'Manteau camel, pull crème, pantalon taupe, mocassins, sac bordeaux' },
  { id: 'tenue-4', title: 'Blazer ivoire', photo: 'elegance', warmth: 'doux', pieces: 'Blazer ivoire, pantalon assorti, sac beige' },
];
export const EXOS = [
  { id: 'posture', title: 'Posture', img: 'ex-posture', steps: ['Debout, pieds à la largeur du bassin.', 'Imagine un fil qui te grandit par le sommet du crâne.', 'Relâche les épaules, ouvre doucement la poitrine.', 'Respire cinq fois en gardant cette position.'] },
  { id: 'diction', title: 'Diction', img: 'ex-diction', steps: ['Choisis un paragraphe que tu aimes.', 'Lis-le à voix haute, lentement, en articulant chaque syllabe.', 'Marque une vraie pause à chaque point.', 'Relis-le une seconde fois avec le sourire.'] },
  { id: 'communication', title: 'Communication', img: 'ex-voix', steps: ['Pense à une idée que tu voudrais partager.', 'Dis-la en une seule phrase, à voix haute.', 'Ajoute un exemple concret.', 'Termine par ce que tu aimerais, simplement et avec calme.'] },
];
export interface GStep { id: string; label: string; icon: string }
export const ROUTINES: Record<string, { title: string; steps: GStep[] }> = {
  soir: { title: 'Routine du soir', steps: [{ id: 'demaquille', label: 'Démaquille-toi', icon: 'coton' }, { id: 'nettoie', label: 'Nettoie ton visage', icon: 'bulles' }, { id: 'hydrate', label: 'Hydrate ta peau', icon: 'creme' }, { id: 'levres', label: 'Hydrate tes lèvres', icon: 'levres' }, { id: 'mains', label: 'Masse tes mains', icon: 'main' }, { id: 'cheveux', label: 'Brosse tes cheveux', icon: 'brosse' }] },
  corps: { title: 'Soins du corps', steps: [{ id: 'gommage', label: 'Fais un gommage doux', icon: 'bulles' }, { id: 'corps', label: 'Hydrate ton corps', icon: 'flacon' }, { id: 'mains', label: 'Prends soin de tes mains', icon: 'main' }, { id: 'pieds', label: 'Hydrate tes pieds', icon: 'pied' }] },
  shower: { title: 'Everything Shower', steps: [{ id: 'serviette', label: 'Prépare ta serviette', icon: 'serviette' }, { id: 'cheveux', label: 'Lave tes cheveux', icon: 'bulles' }, { id: 'masque', label: 'Applique ton masque', icon: 'creme' }, { id: 'corps', label: 'Lave ton corps', icon: 'goutte' }, { id: 'hydrate', label: 'Hydrate ta peau', icon: 'flacon' }, { id: 'pyjama', label: 'Enfile ton pyjama', icon: 'pyjama' }] },
};
export const EXTRA_STEPS: GStep[] = [{ id: 'epilation', label: 'Épile-toi si tu en as envie', icon: 'flacon' }, { id: 'gommage', label: 'Fais un gommage doux', icon: 'bulles' }, { id: 'pieds', label: 'Hydrate tes pieds', icon: 'pied' }, { id: 'ongles', label: 'Soigne tes ongles', icon: 'main' }, { id: 'mains', label: 'Masse tes mains', icon: 'main' }];
export const PRODUCTS = [{ id: 'nettoyant', name: 'Nettoyant visage', photo: 'p-nettoyant' }, { id: 'creme', name: 'Crème hydratante', photo: 'p-creme' }, { id: 'baume', name: 'Baume à lèvres', photo: 'p-baume' }];
export const DECOR = [{ id: 'pot', name: 'Pot fleuri', photo: 'pot', need: 1, w: 21 }, { id: 'papillon', name: 'Papillon', photo: 'papillon', need: 2, w: 11 }, { id: 'fontaine', name: 'Fontaine', photo: 'g-fontaine', need: 4, w: 24 }];
export const SIZE: Record<string, number> = { tulipe: 19, tournesol: 22, marguerite: 13, lavande: 24, rose: 12, pot: 21, papillon: 11, fontaine: 24 };
