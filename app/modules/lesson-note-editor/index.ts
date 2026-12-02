import {
  describeNoteEditor as describe,
  type NoteEditorInput,
  type NoteEditorState,
} from "./lib/status";

export type {
  NoteEditorInput,
  NoteEditorState,
  NoteEditorStatus,
} from "./lib/status";

/**
 * What the Lesson page's note editor shows for a draft: its status line, the
 * character count, and whether Save is allowed. Pure, so the page renders it
 * and the tests pin it without a browser.
 */
export function describeNoteEditor(input: NoteEditorInput): NoteEditorState {
  return describe(input);
}
