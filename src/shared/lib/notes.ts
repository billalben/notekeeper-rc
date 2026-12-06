import type { Note, Notebook } from "@/shared/types";
import { hasTag } from "./tags";

export const sortByPinned = <T extends { pinned: boolean }>(items: T[]): T[] =>
  [...items].sort((a, b) => Number(b.pinned) - Number(a.pinned));

/** A live note: neither archived nor in the trash. */
export const isActiveNote = (note: Note): boolean =>
  note.deletedAt === null && note.archivedAt === null;

/** An archived note that has not also been moved to the trash. */
const isArchivedNote = (note: Note): boolean =>
  note.deletedAt === null && note.archivedAt !== null;

/**
 * Usage count per tag, keyed by lowercased tag name, across all notes
 * (including trashed ones).
 */
/**
 * The notebook to treat as "current" outside a notebook route: the remembered
 * one while it is still visible, otherwise the first visible notebook. Stored
 * ids may point at trashed or deleted notebooks; resolving at read time keeps
 * that fallback in one place.
 */
export const resolveActiveNotebook = (
  notebooks: Notebook[],
  rememberedId: string | null,
): Notebook | null => {
  let firstVisible: Notebook | null = null;
  for (const notebook of notebooks) {
    if (notebook.deletedAt !== null) continue;
    if (notebook.id === rememberedId) return notebook;
    firstVisible ??= notebook;
  }
  return firstVisible;
};

export const countTagUsageMap = (
  notebooks: Notebook[],
): Record<string, number> => {
  const counts: Record<string, number> = {};

  notebooks.forEach((notebook) =>
    notebook.notes.forEach((note) =>
      note.tags.forEach((tag) => {
        const key = tag.toLowerCase();
        counts[key] = (counts[key] ?? 0) + 1;
      }),
    ),
  );

  return counts;
};

const noteHasTag = (note: Note, tag: string): boolean => hasTag(note.tags, tag);

/**
 * Every visible note (across visible notebooks) that carries **all** of the
 * given tags, case-insensitively. An empty tag list matches nothing.
 */
export const filterNotesByTags = (
  notebooks: Notebook[],
  tags: string[],
): Note[] => {
  if (tags.length === 0) return [];

  return notebooks
    .filter((notebook) => notebook.deletedAt === null)
    .flatMap((notebook) =>
      notebook.notes.filter(
        (note) =>
          isActiveNote(note) && tags.every((tag) => noteHasTag(note, tag)),
      ),
    );
};

/**
 * Every visible (non-trashed) favorite note across visible notebooks, most
 * recently updated first.
 */
export const collectFavoriteNotes = (notebooks: Notebook[]): Note[] =>
  notebooks
    .filter((notebook) => notebook.deletedAt === null)
    .flatMap((notebook) =>
      notebook.notes.filter((note) => isActiveNote(note) && note.favorite),
    )
    .sort((a, b) => b.updatedOn - a.updatedOn);

/**
 * Every visible (non-trashed) pinned note across visible notebooks, most
 * recently updated first.
 */
export const collectPinnedNotes = (notebooks: Notebook[]): Note[] =>
  notebooks
    .filter((notebook) => notebook.deletedAt === null)
    .flatMap((notebook) =>
      notebook.notes.filter((note) => isActiveNote(note) && note.pinned),
    )
    .sort((a, b) => b.updatedOn - a.updatedOn);

/**
 * Every visible (non-trashed) note across visible notebooks, pinned first, then
 * most recently updated first.
 */
export const collectAllNotes = (notebooks: Notebook[]): Note[] =>
  notebooks
    .filter((notebook) => notebook.deletedAt === null)
    .flatMap((notebook) => notebook.notes.filter(isActiveNote))
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) || b.updatedOn - a.updatedOn,
    );

/** Maximum number of notes surfaced in the Recent view. */
const RECENT_NOTES_LIMIT = 20;

/**
 * The most recently updated visible (non-trashed) notes across visible
 * notebooks, newest first, capped at `limit`. Recency wins over pinned order.
 */
export const collectRecentNotes = (
  notebooks: Notebook[],
  limit = RECENT_NOTES_LIMIT,
): Note[] =>
  notebooks
    .filter((notebook) => notebook.deletedAt === null)
    .flatMap((notebook) => notebook.notes.filter(isActiveNote))
    .sort((a, b) => b.updatedOn - a.updatedOn)
    .slice(0, limit);

/**
 * Archived notes that live in active notebooks, newest archive first. Notes
 * whose notebook is in the trash are represented by the notebook in Trash and
 * reappear here once that notebook is restored.
 */
export const collectArchivedNotes = (notebooks: Notebook[]): Note[] =>
  notebooks
    .filter((notebook) => notebook.deletedAt === null)
    .flatMap((notebook) => notebook.notes.filter(isArchivedNote))
    .sort((a, b) => (b.archivedAt ?? 0) - (a.archivedAt ?? 0));

export type MoveDirection = "up" | "down";

interface Movable {
  id: string;
  pinned: boolean;
  deletedAt: number | null;
  /** Notes can be archived; notebooks do not have this field. */
  archivedAt?: number | null;
}

/**
 * Swap an item with its nearest visible (non-trashed, non-archived) neighbour
 * in the given direction. Movement is confined to the item's own pinned group
 * so pinned items always stay above unpinned ones. Returns a new array, or the
 * original array unchanged when no valid move exists.
 */
export const moveWithinGroup = <T extends Movable>(
  items: T[],
  id: string,
  direction: MoveDirection,
): T[] => {
  const index = items.findIndex((item) => item.id === id);
  if (index === -1) return items;

  const target = items[index];
  if (target.deletedAt !== null || (target.archivedAt ?? null) !== null) {
    return items;
  }

  const isVisible = (item: Movable) =>
    item.deletedAt === null && (item.archivedAt ?? null) === null;
  const isSameGroup = (item: Movable) => item.pinned === target.pinned;

  const step = direction === "up" ? -1 : 1;
  let neighbourIndex = -1;
  for (let i = index + step; i >= 0 && i < items.length; i += step) {
    const candidate = items[i];
    if (isVisible(candidate) && isSameGroup(candidate)) {
      neighbourIndex = i;
      break;
    }
    if (isVisible(candidate) && !isSameGroup(candidate)) break;
  }

  if (neighbourIndex === -1) return items;

  const next = [...items];
  next[index] = next[neighbourIndex];
  next[neighbourIndex] = target;
  return next;
};

export interface MoveFlags {
  canMoveUp: boolean;
  canMoveDown: boolean;
}

/**
 * Wrapper objects are cached per source item and flag pair. Note objects are
 * immutable, so an unchanged note keeps the exact same wrapper between
 * renders, which lets `React.memo` skip its card instead of seeing a new
 * object on every store update.
 */
const moveFlagCache = new WeakMap<object, Map<string, MoveFlags>>();

const withFlags = <T extends Movable>(
  item: T,
  canMoveUp: boolean,
  canMoveDown: boolean,
): T & MoveFlags => {
  let byFlags = moveFlagCache.get(item);
  if (!byFlags) {
    byFlags = new Map();
    moveFlagCache.set(item, byFlags);
  }

  const key = `${canMoveUp}:${canMoveDown}`;
  const cached = byFlags.get(key) as (T & MoveFlags) | undefined;
  if (cached) return cached;

  const wrapped = { ...item, canMoveUp, canMoveDown };
  byFlags.set(key, wrapped);
  return wrapped;
};

/**
 * Compute per-item move availability from a list already ordered for display
 * (pinned first). Only same-pinned-state, visible neighbours count.
 */
export const withMoveFlags = <T extends Movable>(
  items: T[],
): (T & MoveFlags)[] =>
  items.map((item, index) => {
    const prev = items[index - 1];
    const next = items[index + 1];
    const sameGroup = (other: Movable | undefined) =>
      other !== undefined &&
      other.deletedAt === null &&
      (other.archivedAt ?? null) === null &&
      other.pinned === item.pinned;

    return withFlags(item, sameGroup(prev), sameGroup(next));
  });

/** Annotate notes with `false` flags for lists where reordering is unavailable. */
export const withoutMoveFlags = <T extends Movable>(
  items: T[],
): (T & MoveFlags)[] => items.map((item) => withFlags(item, false, false));
