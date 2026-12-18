"use client";
import { useEffect, useState } from "react";

export default function InstallButton() {
  const [evt, setEvt] = useState<any>(null);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(true);

  useEffect(() => {
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true;
    setInstalled(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e); };
    const onInstalled = () => setInstalled(true);
    addEventListener("beforeinstallprompt", onPrompt);
    addEventListener("appinstalled", onInstalled);
    return () => { removeEventListener("beforeinstallprompt", onPrompt); removeEventListener("appinstalled", onInstalled); };
  }, []);

  if (installed) return null;
  if (evt) {
    return (
      <button type="button" className="btn btn-sm btn-yellow" onClick={async () => { evt.prompt(); await evt.userChoice; setEvt(null); }}>
        Installer l'application
      </button>
    );
  }
  if (ios) return <small style={{ opacity: .85 }}>Pour installer : touchez Partager, puis « Sur l'écran d'accueil ».</small>;
  return null;
}
