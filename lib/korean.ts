function hasBatchim(word: string): boolean {
  const code = word.charCodeAt(word.length - 1) - 0xac00
  if (code < 0 || code > 11171) return false
  return code % 28 !== 0
}

export function withSubjectParticle(word: string): string {
  return `${word}${hasBatchim(word) ? "이" : "가"}`
}
