/**
 * 일일 가격 수집. Vercel Cron이 매일 GET으로 부른다(`vercel.json`의 crons).
 * `CRON_SECRET`이 설정돼 있으면 Vercel이 `Authorization: Bearer <CRON_SECRET>`을 붙인다.
 * 비밀값이 없거나 틀리면 401이다 — 서버에 `CRON_SECRET`이 없어도 401이다.
 */
import { timingSafeEqual } from "node:crypto"

import { revalidatePath } from "next/cache"

import { collectPrices } from "@/db/prices/collect"

// 함수 제한 시간(ADR 0001). vercel.json의 app/**/route.ts 설정과 같다.
export const maxDuration = 60

export async function GET(request: Request): Promise<Response> {
  if (
    !authorized(request.headers.get("authorization"), process.env.CRON_SECRET)
  ) {
    return new Response("Unauthorized", { status: 401 })
  }

  const report = await collectPrices({
    fredApiKey: process.env.FRED_API_KEY,
    revalidate: (paths) => {
      for (const path of paths) revalidatePath(path)
    },
  })
  return Response.json(report)
}

function authorized(header: string | null, secret: string | undefined) {
  if (!secret || !header) return false
  const expected = Buffer.from(`Bearer ${secret}`)
  const actual = Buffer.from(header)
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}
