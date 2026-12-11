"use server"

import { revalidatePath } from "next/cache"

import { setWatched } from "@/db/admin/watchlist"
import { requireAdmin } from "@/lib/auth/guard"

export type SetWatchedResult =
  { ok: true; watched: boolean } | { ok: false; error: string }

export async function setWatchedAction(
  slug: string,
  watched: boolean
): Promise<SetWatchedResult> {
  await requireAdmin()

  const result = await setWatched(slug, watched)
  if (!result.ok) return result
  revalidatePath("/admin/watchlist")
  return { ok: true, watched }
}
