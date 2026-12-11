"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"

import { ADMIN_SECTIONS } from "./sections"

export function AdminNav() {
  const pathname = usePathname()

  return (
    <nav aria-label="관리 메뉴">
      <ul className="flex flex-wrap gap-1">
        {ADMIN_SECTIONS.map((section) => {
          const current =
            pathname === section.href || pathname.startsWith(`${section.href}/`)
          return (
            <li key={section.href}>
              <Link
                href={section.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "inline-flex h-8 items-center rounded-xl px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground",
                  "aria-[current=page]:bg-muted aria-[current=page]:font-medium aria-[current=page]:text-foreground"
                )}
              >
                {section.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
