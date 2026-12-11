"use client"

import { usePathname } from "next/navigation"

import { isPublicPath } from "@/lib/auth/paths"

export function PublicOnly({ children }: { children: React.ReactNode }) {
  return isPublicPath(usePathname()) ? children : null
}
