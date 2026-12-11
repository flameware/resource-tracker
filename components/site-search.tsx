"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
} from "@ui-sdk/react/command"
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogShortcut,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog"
import { SearchIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import {
  resourceHref,
  search,
  stockHref,
  type SearchCatalog,
} from "@/lib/search"
import { MARKET_LABEL, PRODUCT_TYPE_LABEL } from "@/lib/study"

const LIMIT = 8

const itemClass =
  "flex cursor-pointer items-baseline gap-2 rounded-xl px-3 py-2 text-sm data-highlighted:bg-muted"
const groupLabelClass =
  "px-3 pt-2 pb-1 text-xs font-medium text-muted-foreground"

export function SiteSearch({ catalog }: { catalog: SearchCatalog }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const result = search(catalog, query)
  const resources = result.resources.slice(0, LIMIT)
  const stocks = result.stocks.slice(0, LIMIT)

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setQuery("")
      }}
    >
      <DialogTrigger
        shortcut="mod+k"
        className={buttonVariants({ variant: "outline", size: "sm" })}
      >
        <SearchIcon aria-hidden="true" />
        검색
        <DialogShortcut className="text-xs text-muted-foreground" />
      </DialogTrigger>
      <DialogBackdrop className="fixed inset-0 bg-black/30" />
      <DialogContent className="fixed top-[12vh] left-1/2 flex w-[min(36rem,calc(100vw-2rem))] -translate-x-1/2 flex-col gap-2 rounded-2xl border bg-background p-3 shadow-lg">
        <DialogTitle className="sr-only">검색</DialogTitle>
        <Command
          filter={false}
          query={query}
          onQueryChange={setQuery}
          onAction={(href) => {
            setOpen(false)
            setQuery("")
            router.push(href)
          }}
          className="flex flex-col gap-2"
        >
          <div className="flex items-center gap-2 rounded-xl border px-3">
            <SearchIcon
              aria-hidden="true"
              className="size-4 text-muted-foreground"
            />
            <CommandInput
              aria-label="자원·종목 검색"
              placeholder="구리, copper, Cu, 티커, 종목 이름"
              className="h-10 flex-1 bg-transparent text-sm outline-none"
            />
          </div>
          <CommandEmpty className="px-3 py-6 text-center text-sm text-muted-foreground">
            {query.trim() === ""
              ? "자원 이름, 원소 기호, 티커, 종목 이름으로 찾습니다."
              : "찾는 자원이나 종목이 없습니다."}
          </CommandEmpty>
          <CommandList className="max-h-[60vh] overflow-y-auto">
            {resources.length > 0 && (
              <CommandGroup>
                <CommandGroupLabel className={groupLabelClass}>
                  자원
                </CommandGroupLabel>
                {resources.map((r) => (
                  <CommandItem
                    key={r.slug}
                    value={resourceHref(r)}
                    className={itemClass}
                  >
                    <span className="font-medium">{r.nameKo}</span>
                    <span className="text-xs text-muted-foreground">
                      {r.symbol ? `${r.symbol} · ${r.nameEn}` : r.nameEn}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {stocks.length > 0 && (
              <CommandGroup>
                <CommandGroupLabel className={groupLabelClass}>
                  종목
                </CommandGroupLabel>
                {stocks.map((s) => (
                  <CommandItem
                    key={`${s.market}:${s.ticker}`}
                    value={stockHref(s)}
                    className={itemClass}
                  >
                    <span className="font-medium">{s.name}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {MARKET_LABEL[s.market]} {s.ticker} ·{" "}
                      {PRODUCT_TYPE_LABEL[s.productType]}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
