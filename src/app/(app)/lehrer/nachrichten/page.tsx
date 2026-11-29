import { Suspense } from "react"
import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { NachrichtenLaden, NachrichtenScreen } from "@/components/screens/nachrichten"

export const metadata: Metadata = { title: "Nachrichten" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader title="Nachrichten" description="Deine eigenen Chats mit Schülerinnen, Schülern und der Verwaltung. Chats anderer siehst du nicht." />
      {/* Der Screen liest ?mit=… aus der Adresse, deshalb steht er in Suspense */}
      <Suspense fallback={<NachrichtenLaden />}>
        <NachrichtenScreen />
      </Suspense>
    </div>
  )
}
