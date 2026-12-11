import { and, desc, eq } from "drizzle-orm"

import { getDb, type Db } from "../index"
import { resourceNotes, resources } from "../schema"

export type ResourceNote = {
  id: number
  writtenOn: string
  body: string
}

export type NoteInput = { writtenOn: string; body: string }

// 메모는 공개 페이지에 나오지 않으므로 다시 만들 경로 대신 바뀐 목록을 돌려준다.
export type NotesResult =
  { ok: true; notes: ResourceNote[] } | { ok: false; error: string }

const NO_RESOURCE = { ok: false, error: "자원을 찾을 수 없습니다." } as const
const NO_NOTE = { ok: false, error: "메모를 찾을 수 없습니다." } as const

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

async function resourceIdOf(slug: string, db: Db): Promise<number | null> {
  const [resource] = await db
    .select({ id: resources.id })
    .from(resources)
    .where(eq(resources.slug, slug))
  return resource?.id ?? null
}

export async function createNote(
  slug: string,
  input: NoteInput,
  db: Db = getDb()
): Promise<NotesResult> {
  const resourceId = await resourceIdOf(slug, db)
  if (resourceId === null) return NO_RESOURCE
  await db.insert(resourceNotes).values({ resourceId, ...input })
  return { ok: true, notes: await listNotes(resourceId, db) }
}

// 메모 번호만으로는 다른 자원의 메모를 건드릴 수 있어 자원과 함께 맞춘다.
export async function updateNote(
  slug: string,
  id: number,
  input: NoteInput,
  db: Db = getDb()
): Promise<NotesResult> {
  const resourceId = await resourceIdOf(slug, db)
  if (resourceId === null) return NO_RESOURCE
  const updated = await db
    .update(resourceNotes)
    .set(input)
    .where(
      and(eq(resourceNotes.id, id), eq(resourceNotes.resourceId, resourceId))
    )
    .returning({ id: resourceNotes.id })
  if (updated.length === 0) return NO_NOTE
  return { ok: true, notes: await listNotes(resourceId, db) }
}

export async function deleteNote(
  slug: string,
  id: number,
  db: Db = getDb()
): Promise<NotesResult> {
  const resourceId = await resourceIdOf(slug, db)
  if (resourceId === null) return NO_RESOURCE
  const deleted = await db
    .delete(resourceNotes)
    .where(
      and(eq(resourceNotes.id, id), eq(resourceNotes.resourceId, resourceId))
    )
    .returning({ id: resourceNotes.id })
  if (deleted.length === 0) return NO_NOTE
  return { ok: true, notes: await listNotes(resourceId, db) }
}
