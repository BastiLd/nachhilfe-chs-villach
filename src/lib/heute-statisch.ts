import { isoTag } from "@/lib/dates"

/**
 * Ersatz für `heute-server.ts` beim statischen Export (GitHub Pages, siehe next.config.ts).
 * Der Tag des Bauens steht in der Seite; im Browser gleicht `HeuteProvider` ihn mit der echten Uhr ab.
 */
export async function heuteServer() {
  return isoTag(new Date())
}
