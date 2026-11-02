import type { Note, Notebook } from "@/shared/types";
import { generateID } from "@/shared/lib/id";
import {
  importFileSchema,
  type ImportFile,
  type ImportNote,
  type ImportNotebook,
} from "@/shared/lib/backupSchema";
import {
  collectTags,
  mergeTags,
  normalizeTag,
  sortTags,
} from "@/shared/lib/tags";
import { MAX_NOTEBOOK_NAME_LENGTH } from "@/shared/lib/constants";

export interface ImportedBackup {
  notebooks: Notebook[];
  tags: string[];
}

export interface BackupIssue {
  path: string;
  message: string;
}

/** Thrown when a selected file is not a recognizable Notekeeper backup. */
export class BackupParseError extends Error {
  readonly issues: BackupIssue[];

  constructor(
    message = "Unrecognized backup format",
    issues: BackupIssue[] = [],
  ) {
    super(message);
    this.name = "BackupParseError";
    this.issues = issues;
  }
}

/** Normalize validated tag strings, dropping blanks and case-insensitive dupes. */
const normalizeTags = (values: string[]): string[] => {
  const tags: string[] = [];
  for (const raw of values) {
    const tag = normalizeTag(raw);
    if (tag && !tags.some((item) => item.toLowerCase() === tag.toLowerCase())) {
      tags.push(tag);
    }
  }
  return tags;
};

/** Build a fresh note, discarding the source ID and reviving any fields. */
const importNote = (note: ImportNote, notebookId: string): Note => {
  const postedOn = note.postedOn ?? Date.now();

  return {
    id: generateID(),
    notebookId,
    title: note.title,
    text: note.text,
    tags: normalizeTags(note.tags),
    postedOn,
    updatedOn: note.updatedOn ?? postedOn,
    deletedAt: null,
    archivedAt: note.archivedAt,
    pinned: note.pinned,
    favorite: note.favorite,
  };
};

const importNotebook = (notebook: ImportNotebook): Notebook => {
  const id = generateID();
  const name = notebook.name.trim();

  return {
    id,
    name: (name || "Untitled").slice(0, MAX_NOTEBOOK_NAME_LENGTH),
    notes: notebook.notes.map((note) => importNote(note, id)),
    deletedAt: null,
    pinned: notebook.pinned,
  };
};

const toBackupError = (result: {
  error: { issues: { path: PropertyKey[]; message: string }[] };
}): BackupParseError => {
  const issues = result.error.issues.map((issue) => ({
    path: issue.path.length > 0 ? issue.path.join(".") : "(root)",
    message: issue.message,
  }));
  const first = issues[0];

  return new BackupParseError(
    first
      ? `Invalid backup at ${first.path}: ${first.message}`
      : "Unrecognized backup format",
    issues,
  );
};

/**
 * Parse a full-backup JSON file (as produced by "Export all") into internal
 * notebooks ready to append. Every incoming ID is discarded and regenerated so
 * an import can never collide with existing data. The backup's tag registry is
 * folded into the tags actually carried by the imported notes.
 */
export const parseBackupFile = (text: string): ImportedBackup => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new BackupParseError("Backup is not valid JSON");
  }

  const result = importFileSchema.safeParse(parsed);
  if (!result.success) throw toBackupError(result);

  const file: ImportFile = result.data;
  const notebooks = file.notebooks.map(importNotebook);
  const tags = sortTags(
    mergeTags(collectTags(notebooks), normalizeTags(file.tags)),
  );

  return { notebooks, tags };
};
