import { cacheLife } from "next/cache"

import { isoTag } from "@/lib/dates"

/**
 * Der heutige Tag in der Zeitzone der Schule, auf dem Server.
 * Mit „use cache“ darf hier die Uhr gelesen werden, ohne dass die Seite bei jedem Aufruf neu gebaut wird;
 * der Wert wird stündlich erneuert. Im Browser gleicht `HeuteProvider` ihn mit der echten Uhr ab.
 */
export async function heuteServer() {
  "use cache"
  cacheLife("hours")
  return isoTag(new Date())
}
