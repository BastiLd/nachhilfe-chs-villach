import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { TeamChatVerwaltung } from "@/components/plattform/team-chat"

export const metadata: Metadata = { title: "Nachrichten" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Plattform-Admin" title="Nachrichten" description="Dein Team-Chat mit der SV und wem du sonst willst. Standard: aus, ihr schreibt über Teams." />
      <TeamChatVerwaltung />
    </div>
  )
}
