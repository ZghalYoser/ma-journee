import { useState, type FormEvent } from 'react';
import { DEFAULT_PLAN, type ShiftKind } from '@shared/planning.ts';
import { INGREDIENTS } from '../data/kitchen.ts';
import { LINK_ERROR, save, sb, toast } from '../lib/store.ts';
import { setSettings, useSettings } from '../lib/domain.ts';
import { Btn, Chip, Field, IconBtn, img, Logo, Screen, Status, Stepper } from '../ui/kit.tsx';
import { Icon } from '../ui/icons.tsx';
import { WeekEditor } from './planning.tsx';
const msg = (e: { message?: string; status?: number } | null) => !e ? '' : /invalid login/i.test(e.message ?? '') ? 'E-mail ou mot de passe incorrect.' : /fetch|network|load failed/i.test(e.message ?? '') ? 'Pas de connexion. Réessaie dans un instant.' : e.status === 429 ? 'Trop d’essais. Patiente quelques minutes.' : 'Une erreur est survenue. Réessaie.';
function Pass({ value, set, label, auto }: { value: string; set: (v: string) => void; label: string; auto: string }) { const [v, sv] = useState(false); return <div className="inp"><Icon n="cadenas" size={24} /><input type={v ? 'text' : 'password'} aria-label={label} placeholder={label} autoComplete={auto} value={value} onChange={(e) => set(e.target.value)} required minLength={auto === 'new-password' ? 10 : 1} /><IconBtn n={v ? 'oeilbarre' : 'oeil'} label={v ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onClick={() => sv(!v)} /></div>; }
export function Login() {
  const [mail, setMail] = useState(''), [pw, setPw] = useState(''), [err, setErr] = useState(LINK_ERROR ? 'Ce lien a expiré. Demande-en un nouveau.' : ''), [busy, setBusy] = useState(false), [forgot, setForgot] = useState(false), [sent, setSent] = useState(false);
  const submit = async (e: FormEvent) => { e.preventDefault(); setBusy(true); setErr('');
    if (forgot) { const { error } = await sb.auth.resetPasswordForEmail(mail.trim(), { redirectTo: location.origin + location.pathname }); if (error) setErr(msg(error)); else setSent(true); }
    else { const { error } = await sb.auth.signInWithPassword({ email: mail.trim(), password: pw }); if (error) setErr(msg(error)); }
    setBusy(false); };
  return <main className="auth"><img className="tul" src={img('tulipe')} alt="" /><h1 style={{ display: 'contents' }}><Logo big /></h1>
    {forgot && <p className="centre">{sent ? 'Si cette adresse est la tienne, un lien vient de t’être envoyé. Ouvre-le, choisis ton nouveau mot de passe, puis reviens te connecter ici.' : 'Indique ton e-mail pour recevoir un lien de réinitialisation.'}</p>}
    {!sent && <form className="col" style={{ gap: 14 }} onSubmit={submit}><div className="inp"><Icon n="mail" size={24} /><input type="email" aria-label="E-mail" placeholder="E-mail" autoComplete="username" autoCapitalize="none" value={mail} onChange={(e) => setMail(e.target.value)} required /></div>
      {!forgot && <Pass label="Mot de passe" auto="current-password" value={pw} set={setPw} />}{err && <p className="err" role="alert">{err}</p>}<Btn type="submit" icon="check" disabled={busy}>{busy ? 'Un instant…' : forgot ? 'Recevoir le lien' : 'Se connecter'}</Btn></form>}
    <Btn kind="lien" onClick={() => { setForgot(!forgot); setSent(false); setErr(''); }}>{forgot ? 'Retour à la connexion' : 'Mot de passe oublié ?'}</Btn></main>;
}
export function NewPassword() {
  const [pw, setPw] = useState(''), [err, setErr] = useState('');
  return <main className="auth"><h1 className="centre">Nouveau mot de passe</h1><p className="centre">Dix caractères au minimum.</p><form className="col" onSubmit={async (e) => { e.preventDefault(); const { error } = await sb.auth.updateUser({ password: pw }); if (error) setErr(/different/i.test(error.message) ? 'Choisis un mot de passe différent de l’ancien.' : msg(error)); else toast('Ton mot de passe est modifié.'); }}><Pass label="Nouveau mot de passe" auto="new-password" value={pw} set={setPw} />{err && <p className="err" role="alert">{err}</p>}<Btn type="submit" icon="check">Enregistrer</Btn></form></main>;
}
export function Onboarding() {
  const s = useSettings(), [step, setStep] = useState(0), [have, setHave] = useState<string[]>([]), [name, setName] = useState(s.display_name), next = () => { scrollTo(0, 0); setStep(step + 1); };
  const finish = () => { for (const id of have) { const i = INGREDIENTS.find((x) => x.id === id)!; save('stock', { id, name: i.name, place: i.place, available: true, custom: false }); } setSettings({ onboarded: true, display_name: name.trim() }); };
  const steps = [
    { t: 'Faisons connaissance', b: <><Field label="Ton prénom" value={name} autoComplete="given-name" maxLength={60} onChange={(e) => setName(e.target.value)} /><p>Dear Me te propose une journée selon tes horaires. Tout est facultatif, et modifiable plus tard.</p></>, ok: () => setSettings({ display_name: name.trim() }) },
    { t: 'Tes horaires cette semaine', b: <WeekEditor />, ok: () => {} },
    { t: 'Sommeil et trajets', b: <SleepFields />, ok: () => {} },
    { t: 'Tes envies', b: <SportFields />, ok: () => {} },
    { t: 'Dans ta cuisine', b: <><p>Touche ce que tu as déjà, sans rien peser.</p>{(['frigo', 'congelateur', 'placard'] as const).map((p) => <section key={p} className="col"><h3>{{ frigo: 'Frigo', congelateur: 'Congélateur', placard: 'Placard' }[p]}</h3><div className="wrap">{INGREDIENTS.filter((i) => i.place === p).map((i) => <Chip key={i.id} on={have.includes(i.id)} onClick={() => setHave(have.includes(i.id) ? have.filter((x) => x !== i.id) : [...have, i.id])}>{i.plural ?? i.name}</Chip>)}</div></section>)}</>, ok: finish },
  ], c = steps[step];
  return <main className="screen imm" style={{ paddingTop: 'calc(var(--st) + 18px)' }}><Status /><div className="centre"><Logo /></div><small className="centre">Étape {step + 1} sur {steps.length}</small><h1 className="centre">{c.t}</h1>{c.b}<Btn icon="check" onClick={() => { c.ok(); if (step < steps.length - 1) next(); }}>{step < steps.length - 1 ? 'Continuer' : 'C’est prêt'}</Btn><Btn kind="lien" onClick={() => (step < steps.length - 1 ? next() : finish())}>Plus tard</Btn></main>;
}
const LAB: Record<string, string> = { defaut: 'Jours sans contrainte', matin: 'Avant un matin', apresmidi: 'Après un après-midi', nuit: 'Après une nuit' };
export function SleepFields() {
  const s = useSettings(), sl = { ...DEFAULT_PLAN.sleep, ...s.sleep };
  return <><Stepper label="Trajet, porte à porte" value={s.commute_min} min={0} max={180} step={5} fmt={(n) => `${n} min`} onChange={(n) => setSettings({ commute_min: n })} /><h3>Ton sommeil</h3><small>Aucun rappel ne sera envoyé pendant ces plages. Elles se décalent si ton travail l’exige.</small>
    {(Object.keys(LAB) as (keyof typeof sl)[]).map((k) => <fieldset key={k} className="carte" style={{ margin: 0 }}><legend className="lab">{LAB[k]}</legend><div className="row"><div className="grow"><Field label="Coucher" type="time" value={sl[k].start} onChange={(e) => e.target.value && setSettings({ sleep: { ...sl, [k]: { ...sl[k], start: e.target.value } } })} /></div><div className="grow"><Field label="Réveil" type="time" value={sl[k].end} onChange={(e) => e.target.value && setSettings({ sleep: { ...sl, [k]: { ...sl[k], end: e.target.value } } })} /></div></div></fieldset>)}</>;
}
export function SportFields() {
  const s = useSettings(), sp = s.sport, set = (p: typeof sp) => setSettings({ sport: { ...sp, ...p } }), rest = sp.rest_days ?? DEFAULT_PLAN.sport_rest_days, w = s.wellbeing;
  return <><h3>Durée de tes séances</h3><div className="wrap">{[5, 10, 15, 20].map((m) => <Chip key={m} on={(sp.minutes ?? 10) === m} onClick={() => set({ minutes: m })}>{m} min</Chip>)}</div>
    <h3>Intensité</h3><div className="wrap"><Chip on={sp.energy === 'douce'} onClick={() => set({ energy: 'douce' })}>Douce</Chip><Chip on={sp.energy !== 'douce'} onClick={() => set({ energy: 'normale' })}>Habituelle</Chip></div>
    <h3>Matériel</h3><div className="wrap"><Chip on={!sp.gear} onClick={() => set({ gear: false })}>Sans matériel</Chip><Chip on={!!sp.gear} onClick={() => set({ gear: true })}>Haltères légers</Chip></div>
    <h3>Jours sans sport</h3><div className="wrap">{['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <button key={i} type="button" className={'chip' + (rest.includes(i) ? ' on' : '')} aria-pressed={rest.includes(i)} aria-label={['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'][i]} style={{ width: 44, padding: 0, textAlign: 'center' }} onClick={() => set({ rest_days: rest.includes(i) ? rest.filter((x) => x !== i) : [...rest, i] })}>{d}</button>)}</div>
    <h3>Petits plaisirs</h3><div className="wrap">{([[undefined, 'Peu importe'], ['gratuit', 'Gratuits'], ['petit', 'Petit budget']] as const).map(([v, l]) => <Chip key={l} on={(w.budget ?? undefined) === v} onClick={() => setSettings({ wellbeing: { ...w, budget: v ?? null } })}>{l}</Chip>)}</div></>;
}
export { type ShiftKind, Screen };
