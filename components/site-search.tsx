"use client"

import { useRef, useState } from "react"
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
import { resourceHref } from "@/lib/elements"
import { SEARCH_INDEX_PATH, search, type SearchCatalog } from "@/lib/search"
import { stockDetailHref } from "@/lib/stocks"
import { MARKET_LABEL, PRODUCT_TYPE_LABEL } from "@/lib/study"

const LIMIT = 8
const EMPTY: SearchCatalog = { resources: [], stocks: [] }

async function fetchSearchIndex(): Promise<SearchCatalog> {
  const response = await fetch(SEARCH_INDEX_PATH)
  if (!response.ok) throw new Error(`검색 목록 ${response.status}`)
  return response.json()
}

const itemClass =
  "flex cursor-pointer items-baseline gap-2 rounded-xl px-3 py-2 text-sm data-highlighted:bg-muted"
const groupLabelClass =
  "px-3 pt-2 pb-1 text-xs font-medium text-muted-foreground"

// 목록은 모든 공개 화면에 실리지 않도록 처음 열 때 정적 경로에서 받는다.
export function SiteSearch({
  loadCatalog = fetchSearchIndex,
}: {
  loadCatalog?: () => Promise<SearchCatalog>
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [catalog, setCatalog] = useState<SearchCatalog | null>(null)
  const [failed, setFailed] = useState(false)
  const loading = useRef(false)
  const result = search(catalog ?? EMPTY, query)
  const resources = result.resources.slice(0, LIMIT)
  const stocks = result.stocks.slice(0, LIMIT)

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setQuery("")
        if (next && !catalog && !loading.current) {
          loading.current = true
          setFailed(false)
          loadCatalog()
            .then(setCatalog, () => setFailed(true))
            .finally(() => {
              loading.current = false
            })
        }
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
            {failed
              ? "검색 목록을 불러오지 못했습니다."
              : query.trim() === ""
                ? "자원 이름, 원소 기호, 티커, 종목 이름으로 찾습니다."
                : catalog
                  ? "찾는 자원이나 종목이 없습니다."
                  : "검색 목록을 불러오는 중입니다."}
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
                    value={resourceHref(r.slug)}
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
                    value={stockDetailHref(s.market, s.ticker)}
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
