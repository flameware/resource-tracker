import { eq } from "drizzle-orm"

import type { Db } from "../index"
import { resources } from "../schema"
import { rejected, type Failure } from "./mutation-result"

export async function findResourceId(
  slug: string,
  db: Db
): Promise<number | null> {
  const [resource] = await db
    .select({ id: resources.id })
    .from(resources)
    .where(eq(resources.slug, slug))
  return resource?.id ?? null
}

export async function withResource<T>(
  slug: string,
  db: Db,
  run: (resourceId: number) => Promise<T>
): Promise<T | Failure> {
  const resourceId = await findResourceId(slug, db)
  return resourceId === null
    ? rejected("자원을 찾을 수 없습니다.")
    : run(resourceId)
}
