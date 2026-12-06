import { useActiveNotebook } from "@/app/hooks/useActiveNotebook";
import { NoteEditor } from "@/features/notes/components/NoteEditor";
import type { NoteSaveInput } from "@/features/notes/types";
import {
  useTagUsage,
  useVisibleNotebooks,
} from "@/shared/stores/noteSelectors";
import { useNoteStore } from "@/shared/stores/useNoteStore";
import { useUIStore } from "@/shared/stores/useUIStore";
import type { Note } from "@/shared/types";

/** Callbacks the app shell provides to whichever editor is showing. */
export interface WorkspaceEditorCallbacks {
  onSave: (data: NoteSaveInput) => Note | undefined;
  onDeleteTag: (tag: string) => void;
  onDelete: (noteId: string) => void;
  onDirtyChange: (dirty: boolean) => void;
  onClose: () => void;
}

interface WorkspaceNoteEditorProps {
  variant: "modal" | "split";
  /** The note being edited; ignored while a new note is being drafted. */
  note: Note | null;
  isCreatingNote: boolean;
  callbacks: WorkspaceEditorCallbacks;
}

/**
 * Connects `NoteEditor` to the workspace: notebooks, tag suggestions, the
 * new-note seed and the default notebook come from the stores, so the modal
 * and split presentations stay in sync without the shell threading them down.
 */
export const WorkspaceNoteEditor = ({
  variant,
  note,
  isCreatingNote,
  callbacks,
}: WorkspaceNoteEditorProps) => {
  const visibleNotebooks = useVisibleNotebooks();
  const tagUsage = useTagUsage();
  const allTags = useNoteStore((state) => state.tags);
  const createTag = useNoteStore((state) => state.createTag);
  const newNoteSeed = useUIStore((state) => state.newNoteSeed);
  const { activeNotebookId } = useActiveNotebook();

  const editingNote = isCreatingNote ? null : note;

  return (
    <NoteEditor
      variant={variant}
      noteId={editingNote?.id}
      title={isCreatingNote ? newNoteSeed?.title : editingNote?.title}
      text={isCreatingNote ? newNoteSeed?.text : editingNote?.text}
      tags={editingNote?.tags}
      favorite={editingNote?.favorite}
      notebookId={editingNote?.notebookId ?? activeNotebookId ?? ""}
      notebooks={visibleNotebooks}
      tagSuggestions={allTags}
      tagUsage={tagUsage}
      isNew={isCreatingNote}
      postedOn={editingNote?.postedOn}
      updatedOn={editingNote?.updatedOn}
      onSave={callbacks.onSave}
      onCreateTag={createTag}
      onDeleteTag={callbacks.onDeleteTag}
      onDelete={callbacks.onDelete}
      onDirtyChange={variant === "split" ? callbacks.onDirtyChange : undefined}
      onClose={callbacks.onClose}
    />
  );
};
