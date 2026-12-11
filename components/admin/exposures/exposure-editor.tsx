"use client"

import {
  addExposureAction,
  deleteExposureAction,
  setExposureReviewAction,
  updateExposureAction,
} from "@/app/admin/exposures/actions"
import { Button } from "@/components/ui/button"
import type { AdminExposure } from "@/db/admin/exposures"
import type { AdminStock } from "@/db/admin/stocks"
import { INTENSITIES, RELATIONS } from "@/db/schema"
import {
  INTENSITY_LABEL,
  MARKET_LABEL,
  PRODUCT_TYPE_LABEL,
  RELATION_LABEL,
} from "@/lib/study"
import { IDLE } from "@/lib/admin/form-state"

import { useFormAction } from "../use-form-action"
import {
  ChoiceField,
  ConfirmDelete,
  FormMessage,
  SubmitButton,
  TextAreaField,
} from "./controls"

const RELATION_CHOICES = RELATIONS.map((value) => ({
  value,
  label: RELATION_LABEL[value],
}))
const INTENSITY_CHOICES = INTENSITIES.map((value) => ({
  value,
  label: INTENSITY_LABEL[value],
}))

export function AddExposureForm({
  resourceId,
  stocks,
}: {
  resourceId: number
  stocks: AdminStock[]
}) {
  const { state, onSubmit, pending, formRef } = useFormAction(
    addExposureAction,
    true
  )
  const stockChoices = stocks.map((s) => ({
    value: String(s.id),
    label: `${s.name} (${MARKET_LABEL[s.market]} ${s.ticker})`,
  }))

  if (stocks.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        먼저 아래에서 종목을 추가하세요.
      </p>
    )
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      className="grid gap-3 rounded-2xl border p-4 sm:grid-cols-[2fr_1fr_1fr]"
    >
      <input type="hidden" name="resourceId" value={resourceId} />
      <ChoiceField
        name="stockId"
        label="종목"
        choices={stockChoices}
        placeholder="종목 고르기"
        required
      />
      <ChoiceField
        name="relation"
        label="관계 유형"
        choices={RELATION_CHOICES}
        placeholder="관계 유형"
        required
      />
      <ChoiceField
        name="intensity"
        label="노출도"
        choices={INTENSITY_CHOICES}
        defaultValue="medium"
        required
      />
      <TextAreaField
        name="rationale"
        label="근거 메모"
        required
        className="sm:col-span-3"
      />
      <div className="flex items-center gap-3 sm:col-span-3">
        <SubmitButton pending={pending}>노출 붙이기</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  )
}

export function ExposureRow({ exposure }: { exposure: AdminExposure }) {
  const edit = useFormAction(updateExposureAction)
  const review = useFormAction(setExposureReviewAction)
  const reviewed = exposure.reviewStatus === "reviewed"
  const key = (
    <>
      <input type="hidden" name="resourceId" value={exposure.resourceId} />
      <input type="hidden" name="stockId" value={exposure.stockId} />
      <input type="hidden" name="relation" value={exposure.relation} />
    </>
  )

  return (
    <li className="flex flex-col gap-3 rounded-2xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-medium">{exposure.stockName}</span>
          <span className="text-sm text-muted-foreground">
            {MARKET_LABEL[exposure.market]} {exposure.ticker} ·{" "}
            {PRODUCT_TYPE_LABEL[exposure.productType]} ·{" "}
            {RELATION_LABEL[exposure.relation]}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={
              reviewed
                ? "text-sm text-muted-foreground"
                : "text-sm font-medium text-amber-700 dark:text-amber-400"
            }
          >
            {reviewed ? "검수 완료" : "초안"}
          </span>
          <form onSubmit={review.onSubmit}>
            {key}
            <input
              type="hidden"
              name="reviewStatus"
              value={reviewed ? "draft" : "reviewed"}
            />
            <Button
              type="submit"
              size="sm"
              variant={reviewed ? "ghost" : "secondary"}
              disabled={review.pending}
            >
              {reviewed ? "초안으로 되돌리기" : "검수 완료"}
            </Button>
          </form>
          <ConfirmDelete
            title="이 노출을 지울까요?"
            description={`${exposure.stockName}의 ${RELATION_LABEL[exposure.relation]} 노출과 근거 메모가 사라집니다.`}
            run={() => {
              const formData = new FormData()
              formData.set("resourceId", String(exposure.resourceId))
              formData.set("stockId", String(exposure.stockId))
              formData.set("relation", exposure.relation)
              return deleteExposureAction(IDLE, formData)
            }}
          />
        </div>
      </div>
      {review.state.status === "error" ? (
        <p role="alert" className="text-sm text-destructive">
          {review.state.errors.join(" ")}
        </p>
      ) : null}
      <form
        onSubmit={edit.onSubmit}
        className="grid gap-3 sm:grid-cols-[8rem_1fr]"
      >
        {key}
        <ChoiceField
          name="intensity"
          label="노출도"
          choices={INTENSITY_CHOICES}
          defaultValue={exposure.intensity}
          required
        />
        <TextAreaField
          name="rationale"
          label="근거 메모"
          defaultValue={exposure.rationale}
          required
        />
        <div className="flex items-center gap-3 sm:col-span-2">
          <SubmitButton pending={edit.pending} variant="outline">
            저장
          </SubmitButton>
          <FormMessage state={edit.state} />
        </div>
      </form>
    </li>
  )
}
