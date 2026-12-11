export type FormState =
  | { status: "idle" }
  | { status: "ok"; message?: string }
  | { status: "error"; errors: string[] }
  | { status: "confirm"; message: string }

export const IDLE: FormState = { status: "idle" }

export function failed(...errors: string[]): FormState {
  return { status: "error", errors }
}
