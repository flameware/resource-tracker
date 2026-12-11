export function text(formData: FormData, key: string): string {
  const value = formData.get(key)
  return typeof value === "string" ? value.trim() : ""
}

export function int(formData: FormData, key: string): number | null {
  const raw = text(formData, key)
  if (!/^\d+$/.test(raw)) return null
  const n = Number(raw)
  return Number.isSafeInteger(n) && n > 0 ? n : null
}

export function oneOf<T extends string>(
  value: unknown,
  values: readonly T[]
): T | undefined {
  return values.find((v) => v === value)
}
