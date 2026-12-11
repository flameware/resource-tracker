"use client"

import {
  useActionState,
  useEffect,
  useRef,
  useTransition,
  type FormEvent,
} from "react"
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@ui-sdk/react/alert-dialog"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select"
import { Textarea } from "@ui-sdk/react/textarea"
import { cn } from "cn"
import { CheckIcon, ChevronDownIcon } from "lucide-react"

import type { FormState } from "@/app/admin/exposures/form-state"
import { Button, buttonVariants } from "@/components/ui/button"

type Action = (previous: FormState, formData: FormData) => Promise<FormState>

// `<form action>`은 거부돼도 폼을 비운다. 직접 제출해서 거부된 입력이 남게 하고,
// 성공했을 때만 `resetOnSuccess`로 비운다.
export function useFormAction(action: Action, resetOnSuccess = false) {
  const [state, dispatch, pending] = useActionState(action, {})
  const [, startTransition] = useTransition()
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (resetOnSuccess && state.ok) formRef.current?.reset()
  }, [state, resetOnSuccess])

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    startTransition(() => dispatch(formData))
  }

  return { state, onSubmit, pending, formRef }
}

const fieldClass = "flex flex-col gap-1.5 text-sm"
const controlClass =
  "w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 data-invalid:border-destructive"

export function TextField({
  name,
  label,
  defaultValue,
  required,
  className,
}: {
  name: string
  label: string
  defaultValue?: string
  required?: boolean
  className?: string
}) {
  return (
    <Field name={name} className={cn(fieldClass, className)}>
      <FieldLabel className="font-medium">{label}</FieldLabel>
      <Input
        defaultValue={defaultValue}
        required={required}
        className={cn(controlClass, "h-9")}
      />
    </Field>
  )
}

export function TextAreaField({
  name,
  label,
  defaultValue,
  required,
  className,
}: {
  name: string
  label: string
  defaultValue?: string
  required?: boolean
  className?: string
}) {
  return (
    <Field name={name} className={cn(fieldClass, className)}>
      <FieldLabel className="font-medium">{label}</FieldLabel>
      <Textarea
        defaultValue={defaultValue}
        required={required}
        rows={2}
        className={cn(controlClass, "min-h-16 py-2")}
      />
    </Field>
  )
}

export type Choice = { value: string; label: string }

export function ChoiceField({
  name,
  label,
  choices,
  defaultValue,
  placeholder,
  required,
  className,
}: {
  name: string
  label: string
  choices: readonly Choice[]
  defaultValue?: string
  placeholder?: string
  required?: boolean
  className?: string
}) {
  return (
    <Field name={name} className={cn(fieldClass, className)}>
      <FieldLabel className="font-medium">{label}</FieldLabel>
      <Select
        defaultValue={defaultValue}
        placeholder={placeholder}
        required={required}
      >
        <ChoiceTrigger />
        <ChoiceContent choices={choices} />
      </Select>
    </Field>
  )
}

export function ChoiceTrigger({ className }: { className?: string }) {
  return (
    <SelectTrigger
      className={cn(
        controlClass,
        "flex h-9 items-center justify-between gap-2 text-left data-placeholder:text-muted-foreground",
        className
      )}
    >
      <SelectValue className="truncate" />
      <ChevronDownIcon aria-hidden="true" className="size-4 opacity-60" />
    </SelectTrigger>
  )
}

export function ChoiceContent({ choices }: { choices: readonly Choice[] }) {
  return (
    <SelectContent className="max-h-(--available-height) min-w-(--anchor-width) overflow-y-auto rounded-xl border bg-popover p-1 text-sm text-popover-foreground shadow-md">
      {choices.map((choice) => (
        <SelectItem
          key={choice.value}
          value={choice.value}
          className="flex cursor-default items-center justify-between gap-3 rounded-lg px-2 py-1.5 outline-none data-highlighted:bg-muted"
        >
          {choice.label}
          <SelectItemIndicator>
            <CheckIcon aria-hidden="true" className="size-4" />
          </SelectItemIndicator>
        </SelectItem>
      ))}
    </SelectContent>
  )
}

export function FormMessage({ state }: { state: FormState }) {
  return (
    <p
      role={state.error ? "alert" : "status"}
      className={cn(
        "min-h-5 text-sm",
        state.error ? "text-destructive" : "text-muted-foreground"
      )}
    >
      {state.error ?? (state.ok ? "저장했습니다." : "")}
    </p>
  )
}

export function SubmitButton({
  pending,
  children,
  variant,
}: {
  pending: boolean
  children: React.ReactNode
  variant?: "default" | "outline"
}) {
  return (
    <Button type="submit" size="sm" variant={variant} disabled={pending}>
      {pending ? "저장 중…" : children}
    </Button>
  )
}

// 거부되면(노출이 남은 종목 등) action이 던져서 대화 상자를 열어 둔 채 이유를 보인다.
export function ConfirmDelete({
  title,
  description,
  run,
}: {
  title: string
  description: string
  run: () => Promise<FormState>
}) {
  return (
    <AlertDialog pendingAnnouncement="지우는 중">
      <AlertDialogTrigger
        className={buttonVariants({ variant: "destructive", size: "sm" })}
      >
        삭제
      </AlertDialogTrigger>
      <AlertDialogBackdrop className="fixed inset-0 bg-black/30" />
      <AlertDialogContent className="fixed top-1/2 left-1/2 flex w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-3 rounded-2xl border bg-background p-5 shadow-lg">
        <AlertDialogTitle className="font-heading text-base font-semibold">
          {title}
        </AlertDialogTitle>
        <AlertDialogDescription className="text-sm text-muted-foreground">
          {description}
        </AlertDialogDescription>
        <AlertDialogClose
          value="confirm"
          action={async () => {
            const result = await run()
            if (result.error) throw new Error(result.error)
          }}
          render={(props, state) => (
            <div className="flex flex-col gap-3">
              <p role="alert" className="min-h-5 text-sm text-destructive">
                {state.error instanceof Error ? state.error.message : ""}
              </p>
              <div className="flex justify-end gap-2">
                <AlertDialogClose
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  취소
                </AlertDialogClose>
                <button
                  {...props}
                  className={buttonVariants({
                    variant: "destructive",
                    size: "sm",
                  })}
                >
                  {state.pending ? "지우는 중…" : "삭제"}
                </button>
              </div>
            </div>
          )}
        />
      </AlertDialogContent>
    </AlertDialog>
  )
}
