import type { FileData } from "./model";

// Convertit l’heure civile de Paris en UTC, sans dépendre du fuseau du navigateur.
export function parisInstant(date: string, time: string) {
  const civil = date + "T" + time;
  const target = Date.parse(civil + ":00Z");
  const fmt = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Paris",
    dateStyle: "short",
    timeStyle: "short",
  });
  for (const hours of [1, 2]) {
    const instant = new Date(target - hours * 3600000);
    if (fmt.format(instant).replace(" ", "T") === civil) return instant;
  }
  throw Error("Heure locale inexistante");
}
const stamp = (d: Date) =>
  d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d+Z$/, "Z");
export function visitCalendar(f: FileData, now = new Date()) {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SIJM//Ateliers Michel//FR",
    "BEGIN:VEVENT",
    "UID:visite-" + f.id + "@ateliers-michel.invalid",
    "SEQUENCE:" + (f.visitRevision ?? 0),
    "DTSTAMP:" + stamp(now),
    "DTSTART:" + stamp(parisInstant(f.date, f.time ?? "09:00")),
    "SUMMARY:Visite - dossier " + f.id,
    "STATUS:" + (f.cancelled ? "CANCELLED" : "CONFIRMED"),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
