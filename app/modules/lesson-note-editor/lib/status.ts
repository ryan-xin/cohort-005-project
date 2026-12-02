import { MAX_NOTE_LENGTH } from "~/lib/notes";

export type NoteEditorInput = {
  /** What is in the box right now. */
  draft: string;
  /** The Note as last saved, or null when the Student has never saved one. */
  saved: { body: string; updatedAt: string } | null;
  saving: boolean;
  error: string | undefined;
};

export type NoteEditorStatus =
  | { kind: "error"; message: string }
  | { kind: "saving" }
  | { kind: "unsaved" }
  | { kind: "saved"; updatedAt: string }
  | { kind: "empty" };

export type NoteEditorState = {
  status: NoteEditorStatus;
  canSave: boolean;
  length: number;
  maxLength: number;
  overLimit: boolean;
};

function isDirty(draft: string, saved: NoteEditorInput["saved"]): boolean {
  // saveNote trims before storing, so a saved body never needs trimming.
  return draft.trim() !== (saved?.body ?? "");
}

function statusOf(input: NoteEditorInput, dirty: boolean): NoteEditorStatus {
  if (input.saving) return { kind: "saving" };
  if (input.error) return { kind: "error", message: input.error };
  if (dirty) return { kind: "unsaved" };
  if (input.saved) return { kind: "saved", updatedAt: input.saved.updatedAt };
  return { kind: "empty" };
}

export function describeNoteEditor(input: NoteEditorInput): NoteEditorState {
  // saveNote trims before it checks the limit, so count what it will store.
  const length = input.draft.trim().length;
  const overLimit = length > MAX_NOTE_LENGTH;
  const dirty = isDirty(input.draft, input.saved);
  const blank = length === 0;

  return {
    status: statusOf(input, dirty),
    canSave: dirty && !blank && !overLimit && !input.saving,
    length,
    maxLength: MAX_NOTE_LENGTH,
    overLimit,
  };
}
