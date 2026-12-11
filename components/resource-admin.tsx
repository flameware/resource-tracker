"use client"

import { Toggle, ToggleIcon } from "@ui-sdk/react/toggle"
import { EyeIcon } from "lucide-react"
import * as React from "react"

import { setWatchedAction } from "@/app/admin/watchlist/actions"
import { buttonVariants } from "@/components/ui/button"
import {
  fetchResourceAdminState,
  type ResourceAdminState,
} from "@/lib/resource-admin"

type ResourceAdmin = {
  slug: string
  state: ResourceAdminState
  update: (patch: Partial<ResourceAdminState>) => void
}

const ResourceAdminContext = React.createContext<ResourceAdmin | null>(null)

// 정적 페이지에 관리자 전용 항목을 끼우는 자리. 서버 렌더와 로그인하지 않은 방문자에게는
// 아무것도 그리지 않고, 화면이 열린 뒤 관리자일 때만 상태를 받아 온다.
export function ResourceAdminProvider({
  slug,
  children,
}: {
  slug: string
  children: React.ReactNode
}) {
  const [state, setState] = React.useState<ResourceAdminState | null>(null)

  React.useEffect(() => {
    let active = true
    fetchResourceAdminState(slug).then((loaded) => {
      if (active) setState(loaded)
    })
    return () => {
      active = false
    }
  }, [slug])

  const value = React.useMemo<ResourceAdmin | null>(
    () =>
      state && {
        slug,
        state,
        update: (patch) =>
          setState((current) => current && { ...current, ...patch }),
      },
    [slug, state]
  )

  return (
    <ResourceAdminContext.Provider value={value}>
      {children}
    </ResourceAdminContext.Provider>
  )
}

// 관리자가 아니거나 아직 받지 못했으면 null.
export function useResourceAdmin(): ResourceAdmin | null {
  return React.useContext(ResourceAdminContext)
}

export function WatchToggle() {
  const admin = useResourceAdmin()
  const [pending, startTransition] = React.useTransition()
  const [error, setError] = React.useState<string | null>(null)
  if (!admin) return null

  const { slug, state, update } = admin
  return (
    <div className="flex items-center gap-2">
      <Toggle
        pressed={state.watched}
        disabled={pending}
        onPressedChange={(watched) => {
          setError(null)
          startTransition(async () => {
            const result = await setWatchedAction(slug, watched)
            if (result.ok) update({ watched: result.watched })
            else setError(result.error)
          })
        }}
        className={buttonVariants({
          variant: "outline",
          size: "sm",
          className:
            "data-pressed:border-primary data-pressed:bg-primary/10 data-pressed:text-foreground",
        })}
      >
        <ToggleIcon>
          <EyeIcon />
        </ToggleIcon>
        관심 자원
      </Toggle>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
