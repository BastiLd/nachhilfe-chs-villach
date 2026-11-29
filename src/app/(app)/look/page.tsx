import type { Metadata } from "next"

import { LookEditor } from "@/components/avatar/look-editor"

export const metadata: Metadata = { title: "Dein Look" }

export default function LookPage() {
  return <LookEditor />
}
