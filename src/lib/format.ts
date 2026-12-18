import { TZ } from "@/lib/config";
export const fmtDate = (d: string | Date) => new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric", timeZone: TZ });
export const fmtDateTime = (d: string | Date) => new Date(d).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: TZ });
export const hm = (d: string | Date) => new Date(d).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
export const dayKey = (d: string | Date) => new Date(d).toLocaleDateString("sv-SE", { timeZone: TZ });
export const dayLabel = (d: string | Date) => new Date(d).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", timeZone: TZ });
// Le Bénin est à UTC+1 toute l'année (pas d'heure d'été)
export const toUtc = (date: string, time: string) => new Date(`${date}T${time}:00+01:00`);
export function weekStart(offset = 0) {
  const now = new Date(Date.now() + 3600e3);
  const dow = (now.getUTCDay() + 6) % 7;
  const mon = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - dow + offset * 7);
  return new Date(mon - 3600e3);
}
export const daysSince = (d?: string | null) => (d ? Math.floor((Date.now() - new Date(d).getTime()) / 86400e3) : null);
export function wa(phone: string, text: string) {
  const d = phone.replace(/\D/g, "");
  return `https://wa.me/${d.length <= 10 ? "229" + d : d}?text=${encodeURIComponent(text)}`;
}
