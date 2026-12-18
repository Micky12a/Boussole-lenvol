import Image from "next/image";
import OrientationForm from "@/components/OrientationForm";

// Page autonome, prête à être insérée dans le site (iframe ou lien). ?embed=1 masque l'en-tête.
export default async function Orientation({ searchParams }: { searchParams: Promise<{ embed?: string }> }) {
  const { embed } = await searchParams;
  return (
    <main className="pub">
      {!embed && (
        <header className="card rise" style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap" }}>
          <div className="logo" style={{ width: 130, margin: 0 }}><Image src="/logo.png" alt="Boussole · L'envol" width={560} height={560} priority /></div>
          <div style={{ flex: 1, minWidth: 220 }}>
            <h1>Trouvons votre cap</h1>
            <p className="mut" style={{ marginTop: 8 }}>Dites-nous où vous en êtes. Un conseiller vous contacte ensuite pour une visioconférence d'orientation.</p>
          </div>
        </header>
      )}
      <OrientationForm />
    </main>
  );
}
