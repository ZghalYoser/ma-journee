import { addDays, weekOf } from '@shared/dates.ts';
import type { Shift } from '@shared/planning.ts';
import { raconte } from '../lib/bilan.ts';
import { FLOWERS, growth, today, useSettings, type Universe } from '../lib/domain.ts';
import { go } from '../lib/router.ts';
import { useStore } from '../lib/store.ts';
import { Bouton } from '../ui/Compagnon.tsx';
import { Btn, Screen } from '../ui/kit.tsx';
export function Bilan() {
  const s = useStore(), n = useSettings().display_name, w = weekOf(today()), l = raconte(s.rows.activities as never, w), sui = w.map((d) => (s.rows.shifts as unknown as Shift[]).find((x) => x.date === addDays(d, 7))), conn = sui.filter(Boolean), tr = conn.filter((x) => x!.kind !== 'repos').length;
  const f = (Object.keys(FLOWERS) as Universe[]).map((u) => ({ u, g: growth(u, s) })).filter((x) => x.g.left).sort((a, b) => b.g.left / b.g.total - a.g.left / a.g.total)[0];
  return <Screen title="Ma semaine"><div className="centre"><Bouton h="joie" size={120} /></div><section className="allez"><h2>{n ? `${n}, cette semaine` : 'Cette semaine'}</h2>{l.map((x) => <p key={x}>{x}</p>)}</section>
    {f && <section className="note"><b>{FLOWERS[f.u].poss} pousse.</b> Encore {f.g.total - f.g.left} moment{f.g.total - f.g.left > 1 ? 's' : ''} et elle fleurit, quand tu veux.</section>}
    <section className="note peche"><b>La semaine prochaine.</b> {conn.length === 7 ? `${tr} jour${tr > 1 ? 's' : ''} de travail et ${7 - tr} de repos.` : 'Je ne connais pas encore tous tes horaires.'}</section>{conn.length < 7 && <Btn kind="contour" icon="calendrier" onClick={() => go('/planning/mois')}>Donner mes horaires</Btn>}</Screen>;
}
