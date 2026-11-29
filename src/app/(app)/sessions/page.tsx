import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { NurTutor } from "@/components/screens/nur-tutor"
import { SessionsScreen } from "@/components/screens/sessions"

export const metadata: Metadata = { title: "Meine Sessions" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader title="Meine Sessions" description="Anfragen an dich als Tutorin oder Tutor und deine Termine." />
      <NurTutor>
        <SessionsScreen />
      </NurTutor>
    </div>
  )
}
