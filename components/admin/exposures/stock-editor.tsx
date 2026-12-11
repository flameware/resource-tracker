"use client"

import {
  createStockAction,
  deleteStockAction,
  updateStockAction,
} from "@/app/admin/exposures/actions"
import type { AdminStock } from "@/db/admin/stocks"
import { MARKETS, PRODUCT_TYPES } from "@/db/schema"
import { IDLE } from "@/lib/admin/form-state"
import { MARKET_LABEL, PRODUCT_TYPE_LABEL } from "@/lib/study"

import { useFormAction } from "../use-form-action"
import {
  ChoiceField,
  ConfirmDelete,
  FormMessage,
  SubmitButton,
  TextField,
} from "./controls"

const MARKET_CHOICES = MARKETS.map((value) => ({
  value,
  label: MARKET_LABEL[value],
}))
const PRODUCT_TYPE_CHOICES = PRODUCT_TYPES.map((value) => ({
  value,
  label: PRODUCT_TYPE_LABEL[value],
}))

const gridClass =
  "grid gap-3 sm:grid-cols-[7rem_8rem_1fr_7rem_auto] sm:items-end"

function StockFields({ stock }: { stock?: AdminStock }) {
  return (
    <>
      <ChoiceField
        name="market"
        label="시장"
        choices={MARKET_CHOICES}
        defaultValue={stock?.market ?? "KR"}
        required
      />
      <TextField
        name="ticker"
        label="티커"
        defaultValue={stock?.ticker}
        required
      />
      <TextField name="name" label="이름" defaultValue={stock?.name} required />
      <ChoiceField
        name="productType"
        label="상품 유형"
        choices={PRODUCT_TYPE_CHOICES}
        defaultValue={stock?.productType ?? "stock"}
        required
      />
    </>
  )
}

export function AddStockForm() {
  const { state, onSubmit, pending, formRef } = useFormAction(
    createStockAction,
    true
  )
  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      className="flex flex-col gap-1 rounded-2xl border p-4"
    >
      <div className={gridClass}>
        <StockFields />
        <SubmitButton pending={pending}>종목 추가</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  )
}

export function StockRow({ stock }: { stock: AdminStock }) {
  const { state, onSubmit, pending } = useFormAction(updateStockAction)
  return (
    <li className="flex flex-col gap-1 border-b pb-3">
      <form onSubmit={onSubmit} className={gridClass}>
        <input type="hidden" name="id" value={stock.id} />
        <StockFields stock={stock} />
        <SubmitButton pending={pending} variant="outline">
          저장
        </SubmitButton>
      </form>
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <span>노출 {stock.exposureCount}건</span>
        <FormMessage state={state} />
        <div className="ml-auto">
          <ConfirmDelete
            title={`${stock.name} 종목을 지울까요?`}
            description={
              stock.exposureCount > 0
                ? `노출 ${stock.exposureCount}건이 붙어 있어 지울 수 없습니다. 노출을 먼저 지우세요.`
                : "붙은 노출이 없는 종목입니다."
            }
            run={() => {
              const formData = new FormData()
              formData.set("id", String(stock.id))
              return deleteStockAction(IDLE, formData)
            }}
          />
        </div>
      </div>
    </li>
  )
}
