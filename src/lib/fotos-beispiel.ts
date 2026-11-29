// Beispielfotos der erfundenen Personen: Kennung der Person → Pfad unter public/.
// (Eigene Datei ohne "use client", damit die Beispieldaten sie auch auf dem Server lesen.)
//
// So kommt ein Beispielfoto dazu:
//  1. Quadratisches JPEG (mindestens 256 × 256 Pixel, Gesicht ungefähr in der Mitte) als
//     public/fotos/<kennung>.jpg ablegen, z. B. public/fotos/lena-moser.jpg. Die Kennungen entstehen in
//     beispiel.ts aus dem Namen („Lena Moser“ → „lena-moser“).
//  2. Die Kennung unten in MIT_BEISPIELFOTO eintragen.
// Nur Kennungen eintragen, deren Datei es wirklich gibt. Wer fehlt, zeigt die gezeichnete Figur, bis ein Foto
// hochgeladen ist. Ein Beispielfoto lässt sich in der App wie ein eigenes ändern oder entfernen.

/** Personen, für die es unter public/fotos/<kennung>.jpg ein Beispielfoto gibt (im Moment noch keine) */
const MIT_BEISPIELFOTO: readonly string[] = []

export const BEISPIEL_FOTOS: Record<string, string> = Object.fromEntries(MIT_BEISPIELFOTO.map((id) => [id, `/fotos/${id}.jpg`]))
