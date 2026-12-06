import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { useTranslation } from "react-i18next";
import { copyText } from "@/shared/lib/clipboard";
import { downloadFile, MIME_MARKDOWN, slugify } from "@/shared/lib/export";
import { toast } from "@/shared/stores/useToastStore";

const COPIED_FEEDBACK_MS = 1500;

interface UseNoteEditorActionsOptions {
  title: string;
  text: string;
  setTitle: (title: string) => void;
  setText: (text: string) => void;
  bodyRef: RefObject<HTMLTextAreaElement | null>;
}

/**
 * Copy, download, and title-field shortcuts for the note editor. Kept apart
 * from the editor so the component only wires state to its sub-components.
 */
export const useNoteEditorActions = ({
  title,
  text,
  setTitle,
  setText,
  bodyRef,
}: UseNoteEditorActionsOptions) => {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  const clearCopyTimer = () => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  };

  useEffect(() => clearCopyTimer, []);

  const focusBody = () => bodyRef.current?.focus();

  const handleCopy = async () => {
    const content = title.trim() ? `${title}\n\n${text}` : text;
    if (!(await copyText(content))) {
      toast.error(t("toasts.copyNoteFailed"));
      return;
    }
    toast.success(t("toasts.copyNoteSuccess"));
    setCopied(true);
    clearCopyTimer();
    copyTimerRef.current = window.setTimeout(
      () => setCopied(false),
      COPIED_FEEDBACK_MS,
    );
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

  // Pasting "Title\n\nBody" into an empty note splits it across both fields.
  const handleTitlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    if (title.trim() || text.trim()) return;
    const pasted = event.clipboardData?.getData("text/plain") ?? "";
    const normalized = pasted.replace(/\r\n?/g, "\n");
    const splitAt = normalized.indexOf("\n\n");
    if (splitAt === -1) return;
    event.preventDefault();
    setTitle(normalized.slice(0, splitAt).trim());
    setText(normalized.slice(splitAt + 2).replace(/^\n+/, ""));
    requestAnimationFrame(focusBody);
  };

  const handleTitleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    focusBody();
  };

  return {
    copied,
    handleCopy,
    handleDownload,
    handleTitlePaste,
    handleTitleKeyDown,
  };
};
