"use client"

import { useActionState } from "react"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from "@ui-sdk/react/password-input"
import { EyeIcon, EyeOffIcon } from "lucide-react"

import { signIn, type SignInState } from "@/app/login/actions"
import { Button } from "@/components/ui/button"

import { controlClass, fieldClass } from "./form-styles"

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(
    signIn,
    {}
  )

  return (
    <form action={action} className="flex flex-col gap-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <Field name="email" className={fieldClass}>
        <FieldLabel className="font-medium">이메일</FieldLabel>
        <Input
          type="email"
          defaultValue={state.email}
          autoComplete="username"
          required
          className={controlClass}
        />
      </Field>
      <Field name="password" className={fieldClass}>
        <FieldLabel className="font-medium">비밀번호</FieldLabel>
        <PasswordInput required className="relative">
          <PasswordInputControl className={`${controlClass} pr-10`} />
          <PasswordInputToggle
            aria-label="비밀번호 보기"
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
          >
            {(toggle) =>
              toggle.visible ? (
                <EyeOffIcon aria-hidden="true" />
              ) : (
                <EyeIcon aria-hidden="true" />
              )
            }
          </PasswordInputToggle>
        </PasswordInput>
      </Field>
      <p role="alert" className="min-h-5 text-sm text-destructive">
        {state.error}
      </p>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "확인 중…" : "로그인"}
      </Button>
    </form>
  )
}
