// Hilfe-Bot: alles, was der Bot weiß, nach Bereichen in eigenen Dateien.
//
// Jede Absicht hat eine Musterfrage (`frage`), viele Beispielsätze, aus denen der Bot lernt, und eine Antwort, die den
// Stand der App kennt: die Rolle, die Einstellungen der Schule und die eigene Anmeldung. Die Sätze stehen bewusst in
// der Sprache der Schülerinnen und Schüler, auch in Mundart: Das Sprachmodul (sprache.ts) bringt sie beim Lernen und
// beim Fragen auf dieselbe Grundform.
//
// Schreibregeln für Antworten:
// - {du-Form|Sie-Form}: Lehrpersonen werden gesiezt, alle anderen geduzt. Aufgelöst wird das an einer Stelle (bot.ts).
// - Vorschläge mit „#“ sind die id einer anderen Absicht und werden zu deren Musterfrage.
// - Links führen nur auf Seiten, die es im Menü der Person gibt; andere lässt bot.ts weg.

import { ANDERES } from "@/lib/bot/wissen/anderes"
import { APP } from "@/lib/bot/wissen/app"
import { DATEN } from "@/lib/bot/wissen/daten"
import { FINDEN } from "@/lib/bot/wissen/finden"
import { PLAUDERN } from "@/lib/bot/wissen/plaudern"
import { ROLLEN } from "@/lib/bot/wissen/rollen"
import { TUTOR } from "@/lib/bot/wissen/tutor"
import type { Absicht } from "@/lib/bot/typen"

export const ABSICHTEN: Absicht[] = [...PLAUDERN, ...FINDEN, ...TUTOR, ...APP, ...DATEN, ...ROLLEN, ...ANDERES]

export const ABSICHT_NACH_ID = new Map(ABSICHTEN.map((a) => [a.id, a]))

export { einstieg } from "@/lib/bot/wissen/plaudern"
