import {
  useEffect,
  useId,
  useRef,
  useState,
  type ClipboardEvent as ReactClipboardEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router";
import { useActionHotkey } from "@/shared/hooks/useActionHotkey";
import { copyText } from "@/shared/lib/clipboard";
import { downloadFile, MIME_MARKDOWN, slugify } from "@/shared/lib/export";
import { isOverlayPath } from "@/shared/lib/workspacePaths";
import { toast } from "@/shared/stores/useToastStore";
import { useNoteStore } from "@/shared/stores/useNoteStore";
import { useSettingsStore } from "@/shared/stores/useSettingsStore";
import { useUIStore } from "@/shared/stores/useUIStore";
import type { Note, NoteRevision, Notebook } from "@/shared/types";
import { ConfirmModal } from "@/shared/ui/ConfirmModal";
import { Dialog, DialogTitle } from "@/shared/ui/Dialog";
import { Icon } from "@/shared/ui/Icon";
import { useAutoSave } from "../hooks/useAutoSave";
import { useMarkdownEditing } from "../hooks/useMarkdownEditing";
import { useNoteDraft } from "../hooks/useNoteDraft";
import type { NoteSaveInput } from "../types";
import { NoteEditorBody } from "./note-editor/NoteEditorBody";
import { NoteEditorFooter } from "./note-editor/NoteEditorFooter";
import { NoteEditorHeader } from "./note-editor/NoteEditorHeader";
import { NoteHistoryPanel } from "./note-editor/NoteHistoryPanel";
import { NoteEditorTitle } from "./note-editor/NoteEditorTitle";
import { NoteToolbar, type EditorMode } from "./NoteToolbar";

const EMPTY_REVISIONS: NoteRevision[] = [];

type NoteEditorVariant = "modal" | "split";

export interface NoteEditorProps {
  variant?: NoteEditorVariant;
  noteId?: string;
  title?: string;
  text?: string;
  tags?: string[];
  favorite?: boolean;
  notebookId: string;
  notebooks: Notebook[];
  tagSuggestions: string[];
  tagUsage: Record<string, number>;
  isNew: boolean;
  postedOn?: number;
  updatedOn?: number;
  onSave: (data: NoteSaveInput) => Note | undefined;
  onCreateTag: (tag: string) => void;
  onDeleteTag: (tag: string) => void;
  onDelete?: (noteId: string) => void;
  onDirtyChange?: (dirty: boolean) => void;
  onClose: () => void;
}

export const NoteEditor = ({
  variant = "modal",
  noteId,
  title: initialTitle,
  text: initialText,
  tags: initialTags,
  favorite: initialFavorite,
  notebookId,
  notebooks,
  tagSuggestions,
  tagUsage,
  isNew,
  postedOn,
  updatedOn,
  onSave,
  onCreateTag,
  onDeleteTag,
  onDelete,
  onDirtyChange,
  onClose,
}: NoteEditorProps) => {
  const { t } = useTranslation();
  const isModal = variant === "modal";

  const [mode, setMode] = useState<EditorMode>("edit");
  const [isExpanded, setIsExpanded] = useState(false);
  const [isConfirmingClose, setIsConfirmingClose] = useState(false);
  const [isConfirmingReload, setIsConfirmingReload] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const autosave = useSettingsStore((state) => state.editor.autosave);
  const showWordCount = useSettingsStore((state) => state.editor.showWordCount);
  const presentation = useSettingsStore((state) => state.editor.presentation);
  const saveChord = useSettingsStore((state) => state.shortcuts.saveNote);
  const { pathname } = useLocation();
  const hasOverlay = isOverlayPath(pathname);
  const isTourOpen = useUIStore((state) => state.isTourOpen);

  const isFullscreen = isModal && presentation === "full";

  const titleId = useId();
  const titleRef = useRef<HTMLInputElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const initialIsNewRef = useRef(isNew);

  const {
    title,
    setTitle,
    text,
    setText,
    tags,
    setTags,
    favorite,
    setFavorite,
    noteId: draftNoteId,
    setSelectedNotebookId,
    notebookValue,
    draft,
    dirty,
    isSavable,
    words,
    savedAt,
    showEdited,
    persist,
    shouldSave,
    discard,
    hasExternalConflict,
    adoptedExternalAt,
    reloadExternal,
    keepLocalChanges,
  } = useNoteDraft({
    noteId,
    title: initialTitle,
    text: initialText,
    tags: initialTags,
    favorite: initialFavorite,
    notebookId,
    notebooks,
    postedOn,
    updatedOn,
    onSave,
    onDirtyChange,
  });

  const { bodyRef, handleFormat } = useMarkdownEditing({ text, setText });

  const revisions = useNoteStore(
    (state) => state.revisions[draftNoteId ?? ""] ?? EMPTY_REVISIONS,
  );

  const { status, schedule, flush, cancel } = useAutoSave({
    onSave: persist,
    shouldSave,
  });

  useEffect(() => {
    if (!autosave || !dirty || hasExternalConflict) return;
    schedule(draft);
  }, [autosave, dirty, draft, schedule, hasExternalConflict]);

  // A pending autosave must not overwrite the version another tab just saved
  // while the user decides how to resolve the conflict.
  useEffect(() => {
    if (hasExternalConflict) cancel();
  }, [hasExternalConflict, cancel]);

  useEffect(() => {
    if (adoptedExternalAt === null) return;
    toast.info(t("toasts.noteUpdatedElsewhere"));
  }, [adoptedExternalAt, t]);

  // Radix calls this once the portalled content is mounted, which is the
  // first moment the title and body fields exist.
  const focusInitialField = (event: Event) => {
    event.preventDefault();
    if (isTourOpen) return;
    if (initialIsNewRef.current) titleRef.current?.focus();
    else bodyRef.current?.focus();
  };

  useEffect(
    () => () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    },
    [],
  );

  const handleModeChange = (next: EditorMode) => {
    setMode(next);
    if (next === "edit") {
      requestAnimationFrame(() => bodyRef.current?.focus());
    }
  };

  const handleSave = () => {
    if (!dirty || !isSavable || hasExternalConflict) return;
    persist(draft);
  };

  const keepLocalVersion = () => {
    keepLocalChanges();
    if (isSavable) persist(draft);
  };

  const loadExternalVersion = () => {
    setIsConfirmingReload(false);
    reloadExternal();
    requestAnimationFrame(() => bodyRef.current?.focus());
  };

  const openHistory = () => {
    if (!draftNoteId) return;
    if (autosave && dirty && !hasExternalConflict) flush();
    setIsHistoryOpen(true);
  };

  const restoreRevision = (revision: NoteRevision) => {
    setTitle(revision.title);
    setText(revision.text);
    setTags([...revision.tags]);
    setIsHistoryOpen(false);
    toast.info(t("toasts.historyRestored"));
    requestAnimationFrame(() => bodyRef.current?.focus());
  };

  const requestClose = () => {
    if (autosave && !hasExternalConflict) {
      flush();
      onClose();
      return;
    }
    if (dirty) {
      setIsConfirmingClose(true);
      return;
    }
    onClose();
  };

  const handleDownload = () => {
    try {
      const filename = `${slugify(title) || "note"}.md`;
      downloadFile(
        filename,
        `# ${title || t("common.untitledNote")}\n\n${text}`,
        MIME_MARKDOWN,
      );
    } catch {
      toast.error(t("toasts.exportNoteFailed"));
    }
  };

  const handleCopy = async () => {
    const content = title.trim() ? `${title}\n\n${text}` : text;
    const succeeded = await copyText(content);
    if (succeeded) {
      toast.success(t("toasts.copyNoteSuccess"));
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1500);
    } else {
      toast.error(t("toasts.copyNoteFailed"));
    }
  };

  const handleTitlePaste = (event: ReactClipboardEvent<HTMLInputElement>) => {
    if (title.trim() || text.trim()) return;
    const pasted = event.clipboardData?.getData("text/plain") ?? "";
    const normalized = pasted.replace(/\r\n?/g, "\n");
    const splitAt = normalized.indexOf("\n\n");
    if (splitAt === -1) return;
    event.preventDefault();
    setTitle(normalized.slice(0, splitAt).trim());
    setText(normalized.slice(splitAt + 2).replace(/^\n+/, ""));
    requestAnimationFrame(() => bodyRef.current?.focus());
  };

  const handleTitleKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      bodyRef.current?.focus();
    }
  };

  useActionHotkey(
    "closeModal",
    () => {
      if (isHistoryOpen) {
        setIsHistoryOpen(false);
        return;
      }
      requestClose();
    },
    {
      enabled:
        !isConfirmingClose && !isConfirmingReload && !hasOverlay && !isTourOpen,
      enableOnFormTags: true,
    },
  );
  useActionHotkey(
    "saveNote",
    () => {
      if (hasExternalConflict) return;
      if (autosave) flush();
      else handleSave();
    },
    { enableOnFormTags: true },
  );
  useActionHotkey(
    "togglePreview",
    () => handleModeChange(mode === "edit" ? "preview" : "edit"),
    { enableOnFormTags: true },
  );
  useActionHotkey("downloadNote", handleDownload, { enableOnFormTags: true });
  useActionHotkey("copyNote", handleCopy, { enableOnFormTags: true });
  useActionHotkey(
    "deleteNote",
    () => {
      if (draftNoteId) onDelete?.(draftNoteId);
    },
    {
      enabled: Boolean(draftNoteId) && Boolean(onDelete),
      enableOnFormTags: true,
    },
  );

  const dialog = (
    <div
      className={`note-dialog${
        isFullscreen
          ? " is-fullscreen"
          : isModal && isExpanded
            ? " is-expanded"
            : ""
      }${isModal ? "" : " is-inline"}`}
      aria-labelledby={isModal ? undefined : titleId}
    >
      <NoteEditorHeader
        notebooks={notebooks}
        notebookValue={notebookValue}
        onNotebookChange={setSelectedNotebookId}
        favorite={favorite}
        onToggleFavorite={() => setFavorite((current) => !current)}
        isModal={isModal}
        isFullscreen={isFullscreen}
        isExpanded={isExpanded}
        onToggleExpanded={() => setIsExpanded((current) => !current)}
        copied={copied}
        onCopy={handleCopy}
        onDownload={handleDownload}
        historyAvailable={Boolean(draftNoteId)}
        onOpenHistory={openHistory}
        onClose={requestClose}
      />

      <NoteEditorTitle
        titleId={titleId}
        titleRef={titleRef}
        title={title}
        onTitleChange={setTitle}
        onTitleKeyDown={handleTitleKeyDown}
        onTitlePaste={handleTitlePaste}
        tags={tags}
        tagSuggestions={tagSuggestions}
        tagUsage={tagUsage}
        onTagsChange={setTags}
        onCreateTag={onCreateTag}
        onDeleteTag={onDeleteTag}
      />

      {hasExternalConflict && (
        <div className="note-conflict" role="alert">
          <Icon name="sync_problem" />
          <div className="note-conflict-text">
            <span className="text-label-large">
              {t("editor.conflictTitle")}
            </span>
            <span className="text-body-small">
              {t("editor.conflictDescription")}
            </span>
          </div>
          <div className="note-conflict-actions">
            <button
              type="button"
              className="note-btn is-ghost"
              onClick={() => setIsConfirmingReload(true)}
            >
              {t("editor.conflictReload")}
            </button>
            <button
              type="button"
              className="note-btn is-primary"
              onClick={keepLocalVersion}
            >
              {t("editor.conflictKeepMine")}
            </button>
          </div>
        </div>
      )}

      {isHistoryOpen ? (
        <NoteHistoryPanel
          revisions={revisions}
          onRestore={restoreRevision}
          onClose={() => setIsHistoryOpen(false)}
        />
      ) : (
        <>
          <NoteToolbar
            mode={mode}
            onModeChange={handleModeChange}
            onFormat={handleFormat}
          />

          <NoteEditorBody
            bodyRef={bodyRef}
            text={text}
            onTextChange={setText}
            mode={mode}
          />
        </>
      )}

      <NoteEditorFooter
        dirty={dirty}
        status={status}
        autosave={autosave}
        isSavable={isSavable && !hasExternalConflict}
        wordCount={words}
        showWordCount={showWordCount}
        postedOn={postedOn}
        savedAt={savedAt}
        showEdited={showEdited}
        saveChord={saveChord}
        onDiscard={discard}
        onSave={handleSave}
      />
    </div>
  );

  return (
    <>
      {isModal ? (
        // The full-screen `.note-overlay` is the dialog content itself, so a
        // click on its backdrop area is handled here rather than by Radix.
        // While the tour runs, the dialog stays non-modal so the tour's
        // tooltip remains focusable and clickable.
        <Dialog
          showOverlay={false}
          modal={!isTourOpen}
          contentClassName={`note-overlay${isFullscreen ? " is-fullscreen" : ""}`}
          contentProps={{
            "aria-describedby": undefined,
            onMouseDown: (event) => {
              if (event.target === event.currentTarget) requestClose();
            },
            onOpenAutoFocus: focusInitialField,
            onInteractOutside: (event) => {
              if (isTourOpen) event.preventDefault();
            },
          }}
        >
          <DialogTitle className="visually-hidden">
            {title || t("common.untitledNote")}
          </DialogTitle>
          {dialog}
        </Dialog>
      ) : (
        dialog
      )}

      {isConfirmingClose && (
        <ConfirmModal
          heading={t("editor.unsavedTitle")}
          description={t("editor.unsavedDescription")}
          confirmLabel={t("editor.discard")}
          stacked
          onConfirm={(confirm) => {
            setIsConfirmingClose(false);
            if (confirm) onClose();
          }}
        />
      )}

      {isConfirmingReload && (
        <ConfirmModal
          heading={t("editor.conflictReloadTitle")}
          description={t("editor.conflictReloadDescription")}
          confirmLabel={t("editor.conflictReloadConfirm")}
          stacked
          onConfirm={(confirm) => {
            if (confirm) loadExternalVersion();
            else setIsConfirmingReload(false);
          }}
        />
      )}
    </>
  );
};
