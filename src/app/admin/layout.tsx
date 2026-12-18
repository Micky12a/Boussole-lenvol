import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import UserMenu from "@/components/UserMenu";
import Nav from "@/components/Nav";
import CommandPalette from "@/components/CommandPalette";
import ThemeSwitcher from "@/components/ThemeSwitcher";
import InstallButton from "@/components/InstallButton";
import RegisterSW from "@/components/RegisterSW";
import NotificationBell from "@/components/NotificationBell";
import FeedbackButton from "@/components/FeedbackButton";
import { requireUser } from "@/lib/auth";
import { logout } from "./actions";

export const metadata: Metadata = {
  title: "Boussole · Espace des coachs",
  manifest: "/admin.webmanifest",
  appleWebApp: { capable: true, title: "Boussole", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#E2000F" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireUser();
  const resp = profile.role === "responsable";
  return (
    <div>
      <header className="tn no-print">
        <div className="tn-in">
          <Link href="/admin" className="brand" aria-label="Boussole, accueil">
            <span className="chip"><Image src="/mark.png" alt="" width={38} height={38} /></span>
            <span className="word">Boussole<small>L'envol</small></span>
          </Link>
          <Nav isResp={resp} />
          <div className="tn-r">
            <CommandPalette isResp={resp} />
            <NotificationBell userId={profile.id} />
            <UserMenu name={profile.full_name} role={resp ? "Responsable" : "Coach"}>
              <div><p className="note" style={{ marginBottom: 8 }}>Thème</p><ThemeSwitcher /></div>
              <InstallButton />
              <form action={logout}><button className="btn btn-sm">Déconnexion</button></form>
            </UserMenu>
          </div>
        </div>
      </header>
      <RegisterSW />
      <div className="page-wrap">{children}<FeedbackButton /></div>
    </div>
  );
}
