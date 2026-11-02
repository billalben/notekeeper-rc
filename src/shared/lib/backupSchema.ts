import { z } from "zod";
import { EXPORT_APP } from "./backupConstants";

const timestamp = z.number();
const nullableTimestamp = timestamp.nullable();

/**
 * Canonical public export shape. The importer derives a slightly more lenient
 * schema from these definitions, so exports and imports always agree on field
 * names and types.
 */
const exportNoteSchema = z.object({
  id: z.string(),
  title: z.string(),
  text: z.string(),
  tags: z.array(z.string()),
  postedOn: timestamp,
  updatedOn: timestamp,
  pinned: z.boolean(),
  favorite: z.boolean(),
  archivedAt: nullableTimestamp,
});

const exportNotebookSchema = z.object({
  id: z.string(),
  name: z.string(),
  pinned: z.boolean(),
  notes: z.array(exportNoteSchema),
});

const exportFileSchema = z.object({
  app: z.literal(EXPORT_APP),
  schemaVersion: z.number().int(),
  exportedAt: z.string(),
  notebooks: z.array(exportNotebookSchema),
  tags: z.array(z.string()),
});

const exportNoteFileSchema = z.object({
  app: z.literal(EXPORT_APP),
  schemaVersion: z.number().int(),
  exportedAt: z.string(),
  notebookName: z.string().nullable(),
  note: exportNoteSchema,
});

export type ExportNote = z.infer<typeof exportNoteSchema>;
export type ExportNotebook = z.infer<typeof exportNotebookSchema>;
export type ExportFile = z.infer<typeof exportFileSchema>;
export type ExportNoteFile = z.infer<typeof exportNoteFileSchema>;

/**
 * Import schemas accept the same types as the canonical export schema but
 * backfill fields that older backups may not have written yet. A missing
 * `title` is still rejected, and a present field with the wrong type is always
 * an error rather than being silently coerced.
 */
const importNoteSchema = exportNoteSchema.omit({ id: true }).extend({
  text: z.string().default(""),
  tags: z.array(z.string()).default([]),
  postedOn: timestamp.optional(),
  updatedOn: timestamp.optional(),
  pinned: z.boolean().default(false),
  favorite: z.boolean().default(false),
  archivedAt: nullableTimestamp.default(null),
});

const importNotebookSchema = exportNotebookSchema.omit({ id: true }).extend({
  name: z.string().default(""),
  pinned: z.boolean().default(false),
  notes: z.array(importNoteSchema).default([]),
});

export const importFileSchema = exportFileSchema.extend({
  schemaVersion: z.number().int().optional(),
  exportedAt: z.string().optional(),
  notebooks: z.array(importNotebookSchema),
  tags: z.array(z.string()).default([]),
});

export type ImportNote = z.infer<typeof importNoteSchema>;
export type ImportNotebook = z.infer<typeof importNotebookSchema>;
export type ImportFile = z.infer<typeof importFileSchema>;
