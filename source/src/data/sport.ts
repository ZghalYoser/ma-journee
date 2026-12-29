/** Poses en 2D (repère 400×260, sol à y=220). Les coudes et genoux sont calculés ; `f` = vue de face. */
export interface Pose { hip: [number, number]; neck: [number, number]; head?: [number, number]; hands: [[number, number], [number, number]]; feet: [[number, number], [number, number]] }
export interface Exercise { id: string; name: string; zones: Zone[]; cue: string; avoid: string; muscles: string; frames: Pose[]; bend?: { k?: [number, number]; e?: [number, number] }; period: number; view?: 'f'; gear?: 'halteres'; soft?: string; flat?: boolean }
export type Zone = 'ventre' | 'taille' | 'fessiers' | 'jambes' | 'posture' | 'corps' | 'mobilite';
export const ZONES: { id: Zone; label: string; img: string }[] = [
  { id: 'ventre', label: 'Ventre', img: 'ventre' }, { id: 'taille', label: 'Taille', img: 'taille' }, { id: 'posture', label: 'Posture', img: 'posture' }, { id: 'fessiers', label: 'Fessiers', img: 'fessiers' }, { id: 'jambes', label: 'Jambes', img: 'jambes' }, { id: 'corps', label: 'Corps entier', img: 'corps' }, { id: 'mobilite', label: 'Mobilité', img: 'mobilite' },
];
const P = (hip: Pose['hip'], neck: Pose['neck'], hands: Pose['hands'], feet: Pose['feet'], head?: Pose['head']): Pose => ({ hip, neck, hands, feet, head });
export const EXERCISES: Exercise[] = [
  { id: 'pont', name: 'Pont fessier', zones: ['fessiers', 'posture'], cue: 'Soulève le bassin en expirant, redescends lentement.', avoid: 'Ne creuse pas le bas du dos.', muscles: 'Fessiers et ischio-jambiers', period: 4, bend: { k: [1, 1], e: [1, 1] },
    frames: [P([205,206],[125,206],[[190,214],[190,214]],[[256,214],[262,214]],[97,203]), P([208,152],[127,201],[[194,214],[194,214]],[[256,214],[262,214]],[98,204])] },
  { id: 'releve', name: 'Relevé de buste', zones: ['ventre'], cue: 'Décolle les épaules en expirant, regard vers les genoux.', avoid: 'Ne tire pas sur ta nuque.', muscles: 'Abdominaux', soft: 'bug', period: 4, bend: { k: [1, 1], e: [-1, -1] },
    frames: [P([205,206],[125,206],[[104,192],[104,192]],[[256,214],[264,214]],[97,202]), P([205,206],[133,176],[[118,158],[118,158]],[[256,214],[264,214]],[111,160])] },
  { id: 'bug', name: 'Dead bug', zones: ['ventre', 'posture'], cue: 'Allonge le bras et la jambe opposés, reviens, change de côté.', avoid: 'Garde le bas du dos en contact avec le tapis.', muscles: 'Ceinture abdominale profonde', period: 6, bend: { k: [1, 1], e: [1, 1] },
    frames: [P([210,206],[130,206],[[134,136],[126,136]],[[262,152],[268,156]],[102,203]), P([210,206],[130,206],[[70,176],[126,136]],[[262,152],[314,184]],[102,203]), P([210,206],[130,206],[[134,136],[126,136]],[[262,152],[268,156]],[102,203]), P([210,206],[130,206],[[134,136],[66,176]],[[312,184],[268,156]],[102,203])] },
  { id: 'birddog', name: 'Bras et jambe opposés', zones: ['posture', 'corps', 'ventre'], cue: 'Tends le bras et la jambe opposés, le dos long. Change de côté.', avoid: 'Ne laisse pas le bassin tourner.', muscles: 'Dos, fessiers et abdominaux', period: 6, bend: { k: [-1, -1], e: [1, 1] },
    frames: [P([232,156],[152,142],[[156,214],[150,214]],[[286,211],[280,211]],[124,138]), P([232,156],[152,142],[[88,132],[150,214]],[[286,211],[338,148]],[124,138]), P([232,156],[152,142],[[156,214],[150,214]],[[286,211],[280,211]],[124,138]), P([232,156],[152,142],[[156,214],[86,132]],[[338,148],[280,211]],[124,138])] },
  { id: 'donkey', name: 'Élévation arrière', zones: ['fessiers', 'jambes'], cue: 'Pousse le talon vers le plafond, genou plié, puis reviens.', avoid: 'Ne cambre pas en fin de mouvement.', muscles: 'Fessiers', period: 4, bend: { k: [-1, -1], e: [1, 1] },
    frames: [P([232,156],[152,142],[[156,214],[150,214]],[[286,211],[280,211]],[124,138]), P([232,156],[152,142],[[156,214],[150,214]],[[288,96],[280,211]],[124,138])] },
  { id: 'chatvache', name: 'Dos rond, dos long', zones: ['mobilite', 'posture'], cue: 'Arrondis le dos en expirant, allonge-le en inspirant.', avoid: 'Bouge sans forcer, à ton rythme.', muscles: 'Mobilité de la colonne', period: 7, bend: { k: [-1, -1], e: [1, 1] },
    frames: [P([232,156],[152,146],[[156,214],[150,214]],[[286,211],[280,211]],[126,130]), P([228,158],[156,150],[[156,214],[150,214]],[[286,211],[280,211]],[136,174])] },
  { id: 'enfant', name: 'Posture de l’enfant', zones: ['mobilite'], cue: 'Assieds-toi sur les talons, allonge les bras et respire.', avoid: 'Écarte les genoux si c’est plus confortable.', muscles: 'Dos et hanches', period: 9, bend: { k: [-1, -1], e: [1, 1] },
    frames: [P([232,156],[152,142],[[140,214],[134,214]],[[286,211],[280,211]],[124,138]), P([276,186],[198,194],[[128,214],[122,214]],[[288,212],[282,212]],[170,202])] },
  { id: 'planche', name: 'Planche sur les genoux', zones: ['ventre', 'corps'], cue: 'Garde une ligne des épaules aux genoux et respire.', avoid: 'Ne laisse pas le bassin s’affaisser.', muscles: 'Abdominaux et épaules', soft: 'birddog', period: 5, bend: { k: [-1, -1], e: [1, 1] },
    frames: [P([214,184],[140,146],[[140,214],[134,214]],[[306,184],[300,188]],[113,134]), P([214,181],[140,144],[[140,214],[134,214]],[[306,184],[300,188]],[113,131])] },
  { id: 'genoucoude', name: 'Genou vers le coude', zones: ['taille', 'corps'], cue: 'Debout, monte le genou sur le côté et rapproche le coude. Change de côté.', avoid: 'Garde le buste ouvert, sans tirer sur la nuque.', muscles: 'Obliques', soft: 'inclinaison', period: 5, view: 'f', flat: true, bend: { k: [-1, 1], e: [1, -1] },
    frames: [P([200,108],[200,34],[[190,2],[210,2]],[[182,214],[218,214]],[200,7]), P([204,110],[184,41],[[166,12],[186,2]],[[146,152],[218,214]],[174,16]), P([200,108],[200,34],[[190,2],[210,2]],[[182,214],[218,214]],[200,7]), P([196,110],[216,41],[[214,2],[234,12]],[[182,214],[254,152]],[226,16])] },
  { id: 'inclinaison', name: 'Inclinaison latérale', zones: ['taille', 'mobilite'], cue: 'Debout, glisse d’un côté puis de l’autre en étirant la taille.', avoid: 'Reste dans un seul plan, sans te pencher en avant.', muscles: 'Obliques et dos', period: 6, view: 'f', flat: true, bend: { e: [1, -1] },
    frames: [P([200,108],[200,34],[[166,104],[234,104]],[[180,214],[220,214]],[200,7]), P([204,108],[178,42],[[146,108],[140,-20]],[[180,214],[220,214]],[166,18]), P([200,108],[200,34],[[166,104],[234,104]],[[180,214],[220,214]],[200,7]), P([196,108],[222,42],[[260,-20],[254,108]],[[180,214],[220,214]],[234,18])] },
  { id: 'squat', name: 'Squat', zones: ['jambes', 'fessiers', 'corps'], cue: 'Descends comme pour t’asseoir, puis pousse dans les talons.', avoid: 'Garde les genoux dans l’axe des pieds.', muscles: 'Cuisses et fessiers', soft: 'chaise', period: 4, bend: { k: [1, 1], e: [-1, -1] }, flat: true,
    frames: [P([200,108],[204,34],[[250,70],[246,72]],[[204,214],[198,214]],[208,7]), P([158,160],[196,94],[[262,104],[258,106]],[[204,214],[198,214]],[208,68])] },
  { id: 'squat-haltere', name: 'Squat avec haltère', zones: ['jambes', 'fessiers', 'corps'], gear: 'halteres', cue: 'Tiens l’haltère contre toi, descends puis pousse dans les talons.', avoid: 'Choisis un poids léger, le dos reste long.', muscles: 'Cuisses et fessiers', soft: 'squat', period: 4, bend: { k: [1, 1], e: [-1, -1] }, flat: true,
    frames: [P([200,108],[204,34],[[228,62],[228,64]],[[204,214],[198,214]],[208,7]), P([158,160],[196,94],[[224,118],[224,120]],[[204,214],[198,214]],[208,68])] },
  { id: 'fente', name: 'Fente arrière', zones: ['jambes', 'fessiers'], cue: 'Recule un pied, plie les deux genoux, puis remonte.', avoid: 'Garde le buste droit, tiens-toi à un mur si besoin.', muscles: 'Cuisses et fessiers', soft: 'pont', period: 4.5, bend: { k: [1, 1], e: [-1, -1] }, flat: true,
    frames: [P([200,108],[202,34],[[212,112],[192,112]],[[202,214],[196,214]],[206,7]), P([190,150],[192,76],[[204,152],[182,152]],[[236,214],[122,208]],[196,49])] },
  { id: 'mollets', name: 'Montée sur pointes', zones: ['jambes', 'posture'], cue: 'Monte sur la pointe des pieds, redescends en contrôlant.', avoid: 'Appuie-toi à un mur si tu cherches l’équilibre.', muscles: 'Mollets', period: 3.5, bend: { k: [1, 1], e: [-1, -1] }, flat: true,
    frames: [P([200,108],[202,34],[[212,112],[192,112]],[[202,214],[196,214]],[206,7]), P([202,96],[204,22],[[214,100],[194,100]],[[204,203],[198,203]],[208,-5])] },
  { id: 'chaise', name: 'Assise contre le mur', zones: ['jambes'], cue: 'Dos au mur, glisse jusqu’à une assise confortable et respire.', avoid: 'Remonte dès que tu en as besoin.', muscles: 'Cuisses', soft: 'mollets', period: 6, bend: { k: [1, 1], e: [-1, -1] }, flat: true,
    frames: [P([160,152],[158,78],[[196,146],[192,148]],[[212,214],[206,214]],[162,51]), P([160,159],[158,85],[[196,153],[192,155]],[[212,214],[206,214]],[162,58])] },
  { id: 'ange', name: 'Ouverture des bras', zones: ['posture', 'mobilite'], cue: 'Debout, monte puis descends les bras, épaules basses.', avoid: 'Ne hausse pas les épaules.', muscles: 'Haut du dos et épaules', period: 5, view: 'f', flat: true, bend: { e: [1, -1] },
    frames: [P([200,108],[200,34],[[146,40],[254,40]],[[182,214],[218,214]],[200,7]), P([200,108],[200,34],[[160,-22],[240,-22]],[[182,214],[218,214]],[200,7])] },
  { id: 'pince', name: 'Étirement assis', zones: ['mobilite', 'jambes'], cue: 'Assise jambes allongées, avance les mains sans forcer.', avoid: 'Plie les genoux si l’arrière des jambes tire.', muscles: 'Dos et arrière des jambes', period: 9, bend: { k: [1, 1], e: [-1, -1] },
    frames: [P([140,204],[146,126],[[208,164],[204,168]],[[244,210],[238,212]],[150,98]), P([140,204],[194,150],[[246,194],[242,196]],[[244,210],[238,212]],[220,138])] },
  { id: 'marche', name: 'Marche sur place', zones: ['corps', 'jambes'], cue: 'Lève un genou puis l’autre, balance les bras en douceur.', avoid: 'Pose les pieds sans bruit.', muscles: 'Tout le corps', period: 2.4, bend: { k: [1, 1], e: [-1, -1] }, flat: true,
    frames: [P([200,108],[202,34],[[236,76],[176,94]],[[204,214],[232,168]],[206,7]), P([200,108],[202,34],[[180,94],[234,76]],[[234,168],[198,214]],[206,7])] },
];
export const exercise = (id: string) => EXERCISES.find((e) => e.id === id) ?? EXERCISES[0];
export interface Step { ex: string; work: number; rest: number }
export interface Program { id: string; title: string; zone: Zone; sub: string; minutes: number; img: string; steps: Step[] }
const TITLES: Record<Zone, [string, string, string]> = { ventre: ['Pilates doux', 'Ventre et posture', 'sport-hero'], taille: ['Taille et souplesse', 'Obliques et mobilité', 'taille'], posture: ['Posture', 'Dos et épaules', 'posture'], fessiers: ['Fessiers', 'Fessiers et arrière des cuisses', 'fessiers'], jambes: ['Jambes', 'Cuisses et mollets', 'jambes'], corps: ['Corps entier', 'Renforcement global', 'corps'], mobilite: ['Étirements', 'Mobilité et relâchement', 'etirement'] };
/** Compose une séance dont la durée totale correspond à la demande : 40 s d'effort, 20 s de repos ; tours répétés si besoin. */
export function buildProgram(zone: Zone, minutes = 10, energy: 'douce' | 'normale' = 'normale', gear = false): Program {
  let pool = EXERCISES.filter((e) => e.zones.includes(zone) && (!e.gear || gear));
  if (gear) pool = pool.filter((e) => e.id !== 'squat' || !pool.some((x) => x.id === 'squat-haltere'));
  if (energy === 'douce') pool = pool.map((e) => (e.soft && !pool.some((x) => x.id === e.soft) ? exercise(e.soft) : e)).filter((e, i, a) => !e.soft && a.indexOf(e) === i);
  const extra = (zone === 'mobilite' ? ['ange', 'inclinaison'] : ['bug', 'pont', 'birddog', 'ange', 'mollets']).map(exercise);
  for (const e of extra) if (pool.length < 4 && !pool.includes(e)) pool.push(e);
  const work = energy === 'douce' ? 30 : 40, rest = 60 - work, end = exercise('enfant'), close = zone !== 'mobilite' && minutes >= 5;
  const n = close ? minutes - 1 : minutes, steps: Step[] = Array.from({ length: n }, (_, i) => ({ ex: pool[i % pool.length].id, work, rest }));
  if (close) steps.push({ ex: end.id, work: 60, rest: 0 }); else if (steps.length) { const l = steps[steps.length - 1]; l.work += l.rest; l.rest = 0; }
  const [title, sub, img] = TITLES[zone];
  return { id: `${zone}-${minutes}-${energy}${gear ? '-h' : ''}`, title: energy === 'douce' && zone !== 'mobilite' ? `${title} en douceur`.replace('doux en douceur', 'tout doux') : title, zone, sub, minutes, img, steps };
}
/** Rotation hebdomadaire ; un jour de repos est prévu par défaut le vendredi. */
export const WEEK_ZONES: Zone[] = ['corps', 'ventre', 'posture', 'fessiers', 'taille', 'jambes', 'mobilite'];
export const REPLACEMENT = (id: string, used: string[], zone: Zone) => (EXERCISES.filter((e) => e.id !== id && !e.gear && e.zones.some((z) => z === zone || exercise(id).zones.includes(z))).sort((a, b) => used.filter((u) => u === a.id).length - used.filter((u) => u === b.id).length));
export interface Video { id: string; title: string; author: string; zones: Zone[] }
/** Vérifiées le 29/12/2026 : publiques et intégrables. Un lien direct reste proposé si l'intégration échoue. */
export const VIDEOS: Video[] = [
  { id: '3wACYd5uC9I', title: '10 minutes de Pilates doux du matin', author: 'Pilates avec Ashley', zones: ['corps', 'mobilite'] },
  { id: 'nNl2FmeMvP4', title: '10 minutes de Pilates, débutants', author: 'Pilates avec Ashley', zones: ['ventre', 'taille'] },
  { id: 'MuNm2QECv0U', title: '10 min Pilates fessiers, débutant', author: 'Le Pilates par une Kiné', zones: ['fessiers', 'jambes'] },
  { id: 'UlSkBdEthp0', title: '10 min mobilité du dos et posture', author: 'Margaux Fitness', zones: ['posture', 'mobilite', 'taille'] },
];
