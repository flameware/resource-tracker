"use server"

import { revalidatePath } from "next/cache"

import type { Failure } from "@/db/admin/mutation-result"
import { setWatched } from "@/db/admin/watchlist"
import { requireAdmin } from "@/lib/auth/guard"

export type SetWatchedResult = { ok: true; watched: boolean } | Failure

export async function setWatchedAction(
  slug: string,
  watched: boolean
): Promise<SetWatchedResult> {
  await requireAdmin()

  const result = await setWatched(slug, watched)
  if (!result.ok) return result
  for (const path of result.revalidate) revalidatePath(path)
  return { ok: true, watched }
}
