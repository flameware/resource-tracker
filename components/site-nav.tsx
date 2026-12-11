"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "cn"

import { NON_ELEMENTS_PATH } from "@/lib/non-elements"

const SITE_SECTIONS = [
  { href: "/", label: "주기율표" },
  { href: NON_ELEMENTS_PATH, label: "비원소 자원" },
  { href: "/stocks", label: "종목" },
] as const

function isCurrent(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function SiteNav() {
  const pathname = usePathname()

  return (
    <nav aria-label="주 메뉴">
      <ul className="flex flex-wrap gap-1">
        {SITE_SECTIONS.map((section) => (
          <li key={section.href}>
            <Link
              href={section.href}
              aria-current={
                isCurrent(pathname, section.href) ? "page" : undefined
              }
              className={cn(
                "inline-flex h-8 items-center rounded-xl px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground",
                "aria-[current=page]:bg-muted aria-[current=page]:font-medium aria-[current=page]:text-foreground"
              )}
            >
              {section.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
