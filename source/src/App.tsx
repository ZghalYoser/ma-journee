import { Dressing } from './screens/dressing.tsx';
import { useEffect } from 'react';
import { useRoute } from './lib/router.ts';
import { DEMO, retry, useStore } from './lib/store.ts';
import { settingsOf, useNow } from './lib/domain.ts';
import type { Zone } from './data/sport.ts';
import { Btn, Logo, Toast } from './ui/kit.tsx';
import { Tabs } from './ui/Nav.tsx';
import { Login, NewPassword, Onboarding } from './screens/auth.tsx';
import { Bell, Home, syncBell } from './screens/home.tsx';
import { Import, Month, ShiftScreen } from './screens/planning.tsx';
import { Confid, Credits, MesImages, Favoris, Horaires, Moi, Notifs, Preferences, Profil } from './screens/profil.tsx';
import { Beaute, BienEtre, Motivation, Checklist, DouaaScreen, Elegance, Exo, IdeaScreen, Rituels, Seance, Sport, ZoneScreen } from './screens/rituels.tsx';
import { AjouterPlat, Courses, Cuisine, Editeur, Fiche, Menu, Prepa, Recettes, Smoothies, Stock } from './screens/cuisine.tsx';
import { ListeScreen, Listes } from './screens/listes.tsx';
import { Jardin, Recompenses } from './screens/jardin.tsx';
import { today } from './lib/domain.ts';
function View() {
  const { parts: [a, b, c], q, path } = useRoute();
  if (a === 'rituels') { if (b === 'sport') return c ? <ZoneScreen key={c} zone={c as Zone} /> : <Sport />; if (b === 'beaute') return c ? <Checklist key={c} list={['soir', 'corps', 'shower'].includes(c) ? c : 'soir'} /> : <Beaute />; if (b === 'motivation') return <Motivation />; if (b === 'douaa') return <DouaaScreen />; if (b === 'dressing') return <Dressing />; if (b === 'elegance') return c ? <Exo key={c} id={c} /> : <Elegance q={q} />; if (b === 'bien-etre') return c?.startsWith('exo-') ? <Exo key={c} id={c.slice(4)} /> : c ? <IdeaScreen key={c} id={c} /> : <BienEtre />; return <Rituels />; }
  if (a === 'cuisine') { switch (b) { case 'stock': return <Stock />; case 'courses': return <Courses />; case 'recettes': return <Recettes />; case 'recette': return <Fiche key={c} id={c} q={q} />; case 'modifier': return <Editeur key={path} id={c} q={q} />; case 'menu': return <Menu />;  case 'ajouter': return <AjouterPlat q={q} />; case 'preparations': return <Prepa />; case 'smoothies': return <Smoothies />; default: return <Cuisine key={q.get('v') ?? ''} q={q} />; } }
  if (a === 'planning') { if (b === 'mois') return <Month />; if (b === 'import') return <Import />; if (b === 'shift') return <ShiftScreen key={path} d={/^\d{4}-\d\d-\d\d$/.test(q.get('d') ?? '') ? q.get('d')! : today()} />; return <Home />; }
  if (a === 'jardin') return b === 'recompenses' ? <Recompenses /> : <Jardin />;
  if (a === 'profil') { switch (b) { case 'moi': return <Moi />; case 'horaires': return <Horaires />; case 'preferences': return <Preferences />; case 'favoris': return <Favoris />; case 'notifications': return <Notifs />; case 'confidentialite': return <Confid />; case 'images': return <MesImages />; case 'credits': return <Credits />; default: return <Profil />; } }
  if (a === 'listes') return b ? <ListeScreen key={b} id={b} /> : <Listes />;
  if (a === 'rappels') return <Bell />; return <Home />;
}
function Ready() {
  const s = useStore(), st = settingsOf(s), { parts, q, path } = useRoute(), now = useNow(); useEffect(() => { syncBell(now); }, [now.date, now.min, st.onboarded]);
  if (!st.onboarded) return <Onboarding />; if (parts[0] === 'seance') return <Seance key={path} q={q} />; return <><View /><Tabs /></>;
}
export function App({ configured }: { configured: boolean }) {
  const s = useStore(), st = settingsOf(s);
  return <div className={st.reduced_motion ? 'calme' : undefined}>{DEMO && <p className="demo">Aperçu à essayer : tes choix restent sur cet appareil.</p>}{!configured ? <main className="auth centre"><Logo big /><p>L’app n’est pas encore reliée à sa base. Voir docs/DEPLOIEMENT.md.</p></main> : s.phase === 'demarrage' ? <main className="auth" aria-busy="true"><Logo big /></main> : s.phase === 'chargement' ? <main className="auth centre" aria-busy={!s.stale}><Logo big />{s.stale ? <><p>Impossible de joindre tes données pour l’instant.</p><Btn onClick={() => void retry()}>Réessayer</Btn></> : <p>Ouverture de ton carnet…</p>}</main> : s.phase === 'connexion' ? <Login /> : s.phase === 'recuperation' ? <NewPassword /> : <Ready />}<Toast /></div>;
}
