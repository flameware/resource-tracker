import type { ResourceAdminState } from "@/db/admin/resource-state"

export type { ResourceAdminState }

type Fetcher = (input: string) => Promise<Response>

// 로그인하지 않았거나 받지 못하면 null: 관리자 전용 항목을 그리지 않는다.
export async function fetchResourceAdminState(
  slug: string,
  fetcher: Fetcher = (input) => fetch(input, { cache: "no-store" })
): Promise<ResourceAdminState | null> {
  try {
    const response = await fetcher(
      `/api/resources/${encodeURIComponent(slug)}/admin`
    )
    if (!response.ok) return null
    return (await response.json()) as ResourceAdminState
  } catch {
    return null
  }
}
