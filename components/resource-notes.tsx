"use client"

import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import { Textarea } from "@ui-sdk/react/textarea"
import * as React from "react"

import {
  createNoteAction,
  deleteNoteAction,
  updateNoteAction,
} from "@/app/admin/notes/actions"
import { ConfirmDelete } from "@/components/admin/exposures/controls"
import {
  controlClass,
  fieldClass,
  textareaClass,
} from "@/components/admin/form-styles"
import { Button } from "@/components/ui/button"
import type { NotesResult, ResourceNote } from "@/db/admin/notes"
import { failed, type FormState } from "@/lib/admin/form-state"
import { localDay } from "@/lib/admin/note-form"

import { Empty, Section } from "./detail-section"
import { useResourceAdmin } from "./resource-admin"

// 관리자에게만 보이는 자원 메모. 정적 화면과 로그인하지 않은 방문자에게는 그리지 않는다.
export function ResourceNotes() {
  const admin = useResourceAdmin()
  if (!admin) return null
  const { slug, state, update } = admin
  return (
    <NotesPanel
      slug={slug}
      today={localDay()}
      notes={state.notes}
      onChange={(notes) => update({ notes })}
    />
  )
}

export function NotesPanel({
  slug,
  today,
  notes,
  onChange,
}: {
  slug: string
  today: string
  notes: readonly ResourceNote[]
  onChange: (notes: ResourceNote[]) => void
}) {
  const [editing, setEditing] = React.useState<number | null>(null)
  return (
    <Section title="자원 메모">
      <NoteForm
        resetOnSave
        defaultValue={{ writtenOn: today, body: "" }}
        submitLabel="메모 남기기"
        submit={(formData) => createNoteAction(slug, formData)}
        onSaved={onChange}
      />
      {notes.length === 0 ? (
        <Empty>아직 남긴 메모가 없습니다.</Empty>
      ) : (
        <ol className="flex flex-col divide-y border-y">
          {notes.map((note) => (
            <li key={note.id} className="py-3">
              {editing === note.id ? (
                <NoteForm
                  defaultValue={note}
                  submitLabel="저장"
                  submit={(formData) =>
                    updateNoteAction(slug, note.id, formData)
                  }
                  onSaved={(next) => {
                    setEditing(null)
                    onChange(next)
                  }}
                  onCancel={() => setEditing(null)}
                />
              ) : (
                <NoteItem
                  note={note}
                  onEdit={() => setEditing(note.id)}
                  onDelete={async () => {
                    const result = await deleteNoteAction(slug, note.id)
                    if (!result.ok) return failed(result.error)
                    onChange(result.notes)
                    return { status: "ok" }
                  }}
                />
              )}
            </li>
          ))}
        </ol>
      )}
    </Section>
  )
}

function NoteItem({
  note,
  onEdit,
  onDelete,
}: {
  note: ResourceNote
  onEdit: () => void
  onDelete: () => Promise<FormState>
}) {
  return (
    <article className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <time
          dateTime={note.writtenOn}
          className="text-sm font-medium text-muted-foreground tabular-nums"
        >
          {note.writtenOn}
        </time>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            aria-label={`${note.writtenOn} 메모 수정`}
            onClick={onEdit}
          >
            수정
          </Button>
          <ConfirmDelete
            title="메모를 지울까요?"
            description={`${note.writtenOn}에 남긴 메모를 지웁니다. 되돌릴 수 없습니다.`}
            run={onDelete}
          />
        </div>
      </div>
      <p className="text-sm whitespace-pre-wrap">{note.body}</p>
    </article>
  )
}

function NoteForm({
  defaultValue,
  submitLabel,
  submit,
  onSaved,
  onCancel,
  resetOnSave = false,
}: {
  defaultValue: { writtenOn: string; body: string }
  submitLabel: string
  submit: (formData: FormData) => Promise<NotesResult>
  onSaved: (notes: ResourceNote[]) => void
  onCancel?: () => void
  resetOnSave?: boolean
}) {
  const formRef = React.useRef<HTMLFormElement>(null)
  const [pending, startTransition] = React.useTransition()
  const [error, setError] = React.useState<string | null>(null)

  return (
    <form
      ref={formRef}
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        const formData = new FormData(event.currentTarget)
        setError(null)
        startTransition(async () => {
          const result = await submit(formData)
          if (!result.ok) return setError(result.error)
          if (resetOnSave) formRef.current?.reset()
          onSaved(result.notes)
        })
      }}
    >
      <Field name="writtenOn" className={`${fieldClass} w-44`}>
        <FieldLabel className="font-medium">날짜</FieldLabel>
        <Input
          type="date"
          required
          defaultValue={defaultValue.writtenOn}
          className={controlClass}
        />
      </Field>
      <Field name="body" className={fieldClass}>
        <FieldLabel className="font-medium">메모</FieldLabel>
        <Textarea
          required
          rows={3}
          defaultValue={defaultValue.body}
          className={textareaClass}
        />
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "저장 중…" : submitLabel}
        </Button>
        {onCancel && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={onCancel}
          >
            취소
          </Button>
        )}
        <p role="alert" className="min-h-5 text-sm text-destructive">
          {error}
        </p>
      </div>
    </form>
  )
}
