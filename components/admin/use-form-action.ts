"use client"

import {
  useActionState,
  useEffect,
  useRef,
  useTransition,
  type FormEvent,
} from "react"

import { IDLE, type FormState } from "@/lib/admin/form-state"

type Action = (previous: FormState, formData: FormData) => Promise<FormState>

// `<form action>`은 거부돼도 폼을 비운다. 직접 제출해서 거부된 입력이 남게 하고,
// 성공했을 때만 `resetOnSuccess`로 비운다.
export function useFormAction(action: Action, resetOnSuccess = false) {
  const [state, dispatch, pending] = useActionState(action, IDLE)
  const [, startTransition] = useTransition()
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (resetOnSuccess && state.status === "ok") formRef.current?.reset()
  }, [state, resetOnSuccess])

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(
      event.currentTarget,
      (event.nativeEvent as SubmitEvent).submitter
    )
    startTransition(() => dispatch(formData))
  }

  return { state, onSubmit, pending, formRef }
}
