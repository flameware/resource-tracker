import Link from "next/link"

import { ADMIN_SECTIONS } from "@/components/admin/sections"
import { requireAdmin } from "@/lib/auth/guard"

export default async function AdminHomePage() {
  await requireAdmin()
  return (
    <section className="flex flex-col gap-3">
      <h1 className="font-heading text-xl font-semibold">관리</h1>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {ADMIN_SECTIONS.map((section) => (
          <li key={section.href}>
            <Link
              href={section.href}
              className="flex h-16 items-center rounded-2xl border px-4 text-sm font-medium hover:bg-muted"
            >
              {section.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
