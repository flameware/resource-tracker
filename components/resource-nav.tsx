import Link from "next/link"
import { cn } from "cn"

import { NON_ELEMENTS_PATH } from "@/lib/non-elements"

const VIEWS = [
  { key: "elements", href: "/", label: "주기율표" },
  { key: "non-elements", href: NON_ELEMENTS_PATH, label: "비원소 자원" },
] as const

export type ResourceView = (typeof VIEWS)[number]["key"]

export function ResourceNav({ current }: { current: ResourceView }) {
  return (
    <nav aria-label="자원 보기">
      <ul className="inline-flex rounded-2xl bg-muted p-[3px] text-sm">
        {VIEWS.map((view) => {
          const active = view.key === current
          return (
            <li key={view.key}>
              <Link
                href={view.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "block rounded-2xl px-3 py-1 font-medium text-foreground/60 outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:text-muted-foreground",
                  active &&
                    "bg-background text-foreground shadow-sm dark:bg-input/30 dark:text-foreground"
                )}
              >
                {view.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
