"use server"

import {
  createNote,
  deleteNote,
  updateNote,
  type NotesResult,
} from "@/db/admin/notes"
import { parseNote } from "@/lib/admin/note-form"
import { requireAdmin } from "@/lib/auth/guard"

export async function createNoteAction(
  slug: string,
  formData: FormData
): Promise<NotesResult> {
  await requireAdmin()
  const parsed = parseNote(formData)
  if (!parsed.ok) return parsed
  return createNote(slug, parsed.value)
}

export async function updateNoteAction(
  slug: string,
  id: number,
  formData: FormData
): Promise<NotesResult> {
  await requireAdmin()
  const parsed = parseNote(formData)
  if (!parsed.ok) return parsed
  return updateNote(slug, id, parsed.value)
}

export async function deleteNoteAction(
  slug: string,
  id: number
): Promise<NotesResult> {
  await requireAdmin()
  return deleteNote(slug, id)
}
