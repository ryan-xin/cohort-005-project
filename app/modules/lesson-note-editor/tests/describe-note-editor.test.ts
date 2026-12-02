import { describe, it, expect } from "vitest";
import { describeNoteEditor } from "../index";
import { MAX_NOTE_LENGTH } from "~/lib/notes";

const saved = {
  body: "Result types beat throws",
  updatedAt: "2026-12-01T10:00:00.000Z",
};
const base = { saving: false, error: undefined };

describe("describeNoteEditor", () => {
  it("invites a first note and blocks Save when nothing is written", () => {
    const state = describeNoteEditor({ ...base, draft: "", saved: null });
    expect(state.status).toEqual({ kind: "empty" });
    expect(state.canSave).toBe(false);
  });

  it("blocks Save on a draft of only whitespace", () => {
    const state = describeNoteEditor({ ...base, draft: "   \n ", saved: null });
    expect(state.status).toEqual({ kind: "empty" });
    expect(state.canSave).toBe(false);
  });

  it("marks a new draft as unsaved and allows Save", () => {
    const state = describeNoteEditor({ ...base, draft: "hello", saved: null });
    expect(state.status).toEqual({ kind: "unsaved" });
    expect(state.canSave).toBe(true);
  });

  it("shows when the note was saved when the draft matches it", () => {
    const state = describeNoteEditor({ ...base, draft: saved.body, saved });
    expect(state.status).toEqual({ kind: "saved", updatedAt: saved.updatedAt });
    expect(state.canSave).toBe(false);
  });

  it("ignores surrounding whitespace when comparing with the saved note", () => {
    const state = describeNoteEditor({
      ...base,
      draft: ` ${saved.body}\n`,
      saved,
    });
    expect(state.status.kind).toBe("saved");
    expect(state.canSave).toBe(false);
  });

  it("marks an edited note as unsaved", () => {
    const state = describeNoteEditor({
      ...base,
      draft: `${saved.body}!`,
      saved,
    });
    expect(state.status).toEqual({ kind: "unsaved" });
    expect(state.canSave).toBe(true);
  });

  it("does not allow saving a cleared note", () => {
    const state = describeNoteEditor({ ...base, draft: "", saved });
    expect(state.status).toEqual({ kind: "unsaved" });
    expect(state.canSave).toBe(false);
  });

  it("does not allow replacing a note with whitespace", () => {
    const state = describeNoteEditor({ ...base, draft: "  \n", saved });
    expect(state.status).toEqual({ kind: "unsaved" });
    expect(state.canSave).toBe(false);
  });

  it("reports saving over everything else and blocks a second Save", () => {
    const state = describeNoteEditor({
      draft: "changed",
      saved,
      saving: true,
      error: "earlier failure",
    });
    expect(state.status).toEqual({ kind: "saving" });
    expect(state.canSave).toBe(false);
  });

  it("shows the server's error until the next save", () => {
    const state = describeNoteEditor({
      ...base,
      draft: "changed",
      saved,
      error: "Too long",
    });
    expect(state.status).toEqual({ kind: "error", message: "Too long" });
    expect(state.canSave).toBe(true);
  });

  it("counts characters against the limit", () => {
    const state = describeNoteEditor({ ...base, draft: "abc", saved: null });
    expect(state.length).toBe(3);
    expect(state.maxLength).toBe(MAX_NOTE_LENGTH);
    expect(state.overLimit).toBe(false);
  });

  it("allows a draft exactly at the limit", () => {
    const draft = "a".repeat(MAX_NOTE_LENGTH);
    const state = describeNoteEditor({ ...base, draft, saved: null });
    expect(state.overLimit).toBe(false);
    expect(state.canSave).toBe(true);
  });

  it("flags a draft over the limit and blocks Save", () => {
    const draft = "a".repeat(MAX_NOTE_LENGTH + 1);
    const state = describeNoteEditor({ ...base, draft, saved: null });
    expect(state.overLimit).toBe(true);
    expect(state.canSave).toBe(false);
  });

  it("counts the trimmed draft, as the server does when it saves", () => {
    const draft = `  ${"a".repeat(MAX_NOTE_LENGTH)}\n\n`;
    const state = describeNoteEditor({ ...base, draft, saved: null });
    expect(state.length).toBe(MAX_NOTE_LENGTH);
    expect(state.overLimit).toBe(false);
    expect(state.canSave).toBe(true);
  });
});
