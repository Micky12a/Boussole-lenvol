"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { submitOrientation } from "@/app/actions";
import { SITUATIONS } from "@/lib/config";

export default function OrientationForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [started] = useState(() => Date.now());

  async function onSubmit(fd: FormData) {
    setBusy(true); setError("");
    const res = await submitOrientation(fd);
    if ("error" in res) { setError(res.error); setBusy(false); return; }
    router.push("/orientation/merci");
  }
  const s = (i: number) => ({ ["--i" as any]: i });
  return (
    <form action={onSubmit} className="stack">
      <input type="hidden" name="started" value={started} />
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden style={{ position: "absolute", left: "-9999px", width: 1, height: 1 }} />
      <section className="card rise stack" style={s(1)}>
        <h2>Vous</h2>
        <div className="row">
          <label className="field">Prénom<input name="first_name" required /></label>
          <label className="field">Nom<input name="last_name" required /></label>
          <label className="field">Téléphone (WhatsApp)<input name="phone" type="tel" required /></label>
          <label className="field">E-mail<input name="email" type="email" required /></label>
        </div>
        <label className="field">Votre situation actuelle
          <select name="situation" defaultValue=""><option value="">Choisir…</option>{SITUATIONS.map((x) => <option key={x}>{x}</option>)}</select>
        </label>
      </section>
      <section className="card rise stack" style={s(2)}>
        <h2>Ce que vous avez en tête</h2>
        <label className="field">Votre objectif ou votre idée (emploi, reconversion, projet…)<textarea name="project_text" rows={5} /></label>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="field" style={{ marginBottom: 6 }}>Orientation pressentie</legend>
          <div className="pills">
            {["Employabilité", "Entrepreneuriat", "Je ne sais pas encore"].map((o, i) => (
              <label key={o} className="btn btn-sm"><input type="radio" name="orientation_pressentie" value={o} defaultChecked={i === 2} /> {o}</label>
            ))}
          </div>
        </fieldset>
      </section>
      <section className="card rise stack" style={s(3)}>
        <h2>Votre visioconférence</h2>
        <label className="field">Vos disponibilités et préférences (jours, horaires)<textarea name="availability" rows={3} /></label>
        <label style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
          <input type="checkbox" name="consent" required style={{ marginTop: 4 }} />
          <span className="note">J'accepte que L'envol conserve ces informations pour organiser mon accompagnement. Elles ne sont lues que par l'équipe de coaching.</span>
        </label>
      </section>
      {error && <p className="err" role="alert">{error}</p>}
      <button className="btn btn-red rise" style={{ ...s(4), justifyContent: "center", padding: 15 }} disabled={busy}>{busy ? "Envoi en cours…" : "Envoyer ma demande"}</button>
    </form>
  );
}
