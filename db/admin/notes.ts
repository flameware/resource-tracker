import { and, desc, eq } from "drizzle-orm"

import { getDb, type Db } from "../index"
import { resourceNotes } from "../schema"
import { rejected, type Failure } from "./mutation-result"
import { withResource } from "./resource-lookup"

export type ResourceNote = {
  id: number
  writtenOn: string
  body: string
}

export type NoteInput = { writtenOn: string; body: string }

// 메모는 공개 페이지에 나오지 않으므로 다시 만들 경로 대신 바뀐 목록을 돌려준다.
export type NotesResult = { ok: true; notes: ResourceNote[] } | Failure

const NO_NOTE = "메모를 찾을 수 없습니다."

export async function listNotes(
  resourceId: number,
  db: Db = getDb()
): Promise<ResourceNote[]> {
  return db
    .select({
      id: resourceNotes.id,
      writtenOn: resourceNotes.writtenOn,
      body: resourceNotes.body,
    })
    .from(resourceNotes)
    .where(eq(resourceNotes.resourceId, resourceId))
    .orderBy(desc(resourceNotes.writtenOn), desc(resourceNotes.id))
}

export async function createNote(
  slug: string,
  input: NoteInput,
  db: Db = getDb()
): Promise<NotesResult> {
  return withResource(slug, db, async (resourceId) => {
    await db.insert(resourceNotes).values({ resourceId, ...input })
    return { ok: true, notes: await listNotes(resourceId, db) } as const
  })
}

// 메모 번호만으로는 다른 자원의 메모를 건드릴 수 있어 자원과 함께 맞춘다.
export async function updateNote(
  slug: string,
  id: number,
  input: NoteInput,
  db: Db = getDb()
): Promise<NotesResult> {
  return withResource(slug, db, async (resourceId): Promise<NotesResult> => {
    const updated = await db
      .update(resourceNotes)
      .set(input)
      .where(
        and(eq(resourceNotes.id, id), eq(resourceNotes.resourceId, resourceId))
      )
      .returning({ id: resourceNotes.id })
    if (updated.length === 0) return rejected(NO_NOTE)
    return { ok: true, notes: await listNotes(resourceId, db) }
  })
}

export async function deleteNote(
  slug: string,
  id: number,
  db: Db = getDb()
): Promise<NotesResult> {
  return withResource(slug, db, async (resourceId): Promise<NotesResult> => {
    const deleted = await db
      .delete(resourceNotes)
      .where(
        and(eq(resourceNotes.id, id), eq(resourceNotes.resourceId, resourceId))
      )
      .returning({ id: resourceNotes.id })
    if (deleted.length === 0) return rejected(NO_NOTE)
    return { ok: true, notes: await listNotes(resourceId, db) }
  })
}
