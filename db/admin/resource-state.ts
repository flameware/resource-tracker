import { eq } from "drizzle-orm"

import { getDb, type Db } from "../index"
import { resources } from "../schema"
import { isWatched } from "./watchlist"

// 자원 상세에서 관리자에게만 보이는 것. 상세 페이지는 정적이라 로그인했을 때 따로 불러온다
// (`/api/resources/[slug]/admin`). 관리자 전용 항목은 여기에 더한다.
export type ResourceAdminState = {
  watched: boolean
}

export async function getResourceAdminState(
  slug: string,
  db: Db = getDb()
): Promise<ResourceAdminState | null> {
  const [resource] = await db
    .select({ id: resources.id })
    .from(resources)
    .where(eq(resources.slug, slug))
  if (!resource) return null
  return { watched: await isWatched(resource.id, db) }
}
