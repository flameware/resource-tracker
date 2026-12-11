import { getDb, type Db } from "../index"
import { listNotes, type ResourceNote } from "./notes"
import { findResourceId } from "./resource-lookup"
import { isWatched } from "./watchlist"

// 자원 상세에서 관리자에게만 보이는 것. 상세 페이지는 정적이라 로그인했을 때 따로 불러온다
// (`/api/resources/[slug]/admin`). 관리자 전용 항목은 여기에 더한다.
export type ResourceAdminState = {
  watched: boolean
  notes: ResourceNote[]
}

export async function getResourceAdminState(
  slug: string,
  db: Db = getDb()
): Promise<ResourceAdminState | null> {
  const resourceId = await findResourceId(slug, db)
  if (resourceId === null) return null
  const [watched, notes] = await Promise.all([
    isWatched(resourceId, db),
    listNotes(resourceId, db),
  ])
  return { watched, notes }
}
