"use client"

import { useActionState } from "react"
import Link from "next/link"
import { Input } from "@ui-sdk/react/input"

import {
  confirmHeldPriceAction,
  type ConfirmHeldState,
} from "@/app/admin/prices/actions"
import { Button } from "@/components/ui/button"
import type { HeldPrice } from "@/db/admin/prices"
import { formatChange, formatMonth, formatUsd } from "@/lib/prices/format"

import { controlClass } from "./form-styles"

export function HeldPriceRow({ held }: { held: HeldPrice }) {
  const [state, action, pending] = useActionState<ConfirmHeldState, FormData>(
    confirmHeldPriceAction,
    {}
  )
  const label = `${held.nameKo} ${formatMonth(held.month)}`

  return (
    <tr className="border-b align-top last:border-0">
      <td className="py-2 pr-4">
        <Link href={`/resources/${held.slug}`} className="hover:underline">
          {held.nameKo}
        </Link>
      </td>
      <td className="py-2 pr-4 tabular-nums">{formatMonth(held.month)}</td>
      <td className="py-2 pr-4 text-right tabular-nums">
        {held.value === null ? "빈 값" : formatUsd(held.value)}
      </td>
      <td className="py-2 pr-4 text-right tabular-nums">
        {held.previousValue === null ? "—" : formatUsd(held.previousValue)}
      </td>
      <td className="py-2 pr-4 text-right tabular-nums">
        {held.changeRate === null ? "—" : formatChange(held.changeRate)}
      </td>
      <td className="py-2">
        <form action={action} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="resourceId" value={held.resourceId} />
          <input type="hidden" name="month" value={held.month} />
          <Input
            name="value"
            inputMode="decimal"
            autoComplete="off"
            placeholder={held.value === null ? "값 입력" : "고친 값(선택)"}
            aria-label={`${label} 고친 값`}
            required={held.value === null}
            className={`${controlClass} w-36`}
          />
          <Button
            type="submit"
            size="sm"
            disabled={pending}
            aria-label={`${label} 확정`}
          >
            확정
          </Button>
          {state.status === "error" ? (
            <p role="alert" className="w-full text-xs text-destructive">
              {state.message}
            </p>
          ) : null}
        </form>
      </td>
    </tr>
  )
}
