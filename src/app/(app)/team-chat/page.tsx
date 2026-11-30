import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { TeamChatSeite } from "@/components/plattform/team-chat"

export const metadata: Metadata = { title: "Team-Chat" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader title="Team-Chat" description="Für die Schülervertretung und das Team rund um die Nachhilfe." />
      <TeamChatSeite />
    </div>
  )
}
