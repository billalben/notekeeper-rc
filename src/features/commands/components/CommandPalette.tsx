import { clsx } from "clsx";
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { Command } from "cmdk";
import { useActionHotkey } from "@/shared/hooks/useActionHotkey";
import { useWorkspaceNavigation } from "@/shared/hooks/useWorkspaceNavigation";
import { useNoteSearch } from "@/features/search/hooks/useNoteSearch";
import {
  collectSearchEntries,
  type SearchResult,
} from "@/features/search/lib/search";
import {
  addSearchHistoryEntry,
  readSearchHistory,
  removeSearchHistoryEntry,
  writeSearchHistory,
} from "@/features/search/lib/searchHistory";
import {
  COMMAND_GROUP_LABELS,
  createCommands,
  filterCommands,
  parsePaletteQuery,
  type PaletteCommand,
} from "@/features/commands/lib/commands";
import { Dialog, DialogTitle } from "@/shared/ui/Dialog";
import { NoteResultItem } from "./NoteResultItem";
import { RecentSearches } from "./RecentSearches";
import { Icon } from "@/shared/ui/Icon";
import { downloadBackupFile } from "@/shared/lib/export";
import { formatChord } from "@/shared/lib/shortcuts";
import { toBaseView } from "@/shared/lib/workspacePaths";
import { useNoteStore } from "@/shared/stores/useNoteStore";
import { useSettingsStore } from "@/shared/stores/useSettingsStore";
import { useThemeStore } from "@/shared/stores/useThemeStore";
import { toast } from "@/shared/stores/useToastStore";
import { useUIStore } from "@/shared/stores/useUIStore";
import type { MainView } from "@/shared/types/route";
import type { Note, SettingsSection } from "@/shared/types";

interface CommandPaletteProps {
  activeTags: string[];
  onOpenNote: (note: Note) => void;
  onClose: () => void;
  onCreateNotebook: () => void;
}

const REPLACE = { replace: true } as const;

export const CommandPalette = ({
  activeTags,
  onOpenNote,
  onClose,
  onCreateNotebook,
}: CommandPaletteProps) => {
  const { t } = useTranslation();
  const {
    openNewNote,
    openBase,
    openNotebook,
    openSettings: openSettingsOverlay,
    openShortcuts,
    clearTags,
  } = useWorkspaceNavigation();
  const notebooks = useNoteStore((state) => state.notebooks);
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const shortcuts = useSettingsStore((state) => state.shortcuts);

  const [query, setQuery] = useState("");
  const [recentSearches, setRecentSearches] = useState(readSearchHistory);
  const deferredQuery = useDeferredValue(query);

  const inputRef = useRef<HTMLInputElement>(null);

  const parsedQuery = parsePaletteQuery(query);
  const deferredParsed = parsePaletteQuery(deferredQuery);
  const isIdle = query.trim().length === 0;
  const hasNoteQuery = !parsedQuery.commandOnly && query.trim().length > 0;
  const noteQuery = deferredParsed.commandOnly ? "" : deferredParsed.query;

  const entries = useMemo(() => collectSearchEntries(notebooks), [notebooks]);
  const { results, isIndexing, isPending } = useNoteSearch(entries, noteQuery);

  const isAwaitingResults =
    hasNoteQuery && (isIndexing || isPending || deferredQuery !== query);

  // Palette commands replace the palette's own history entry, so running one
  // closes the palette and Back returns to where it was opened from.
  const createNote = useCallback(() => openNewNote(REPLACE), [openNewNote]);

  const navigate = useCallback(
    (view: MainView) => openBase(toBaseView(view), null, REPLACE),
    [openBase],
  );

  const selectNotebook = useCallback(
    (notebookId: string) => openNotebook(notebookId, REPLACE),
    [openNotebook],
  );

  const openSettings = useCallback(
    (section: SettingsSection) => openSettingsOverlay(section, REPLACE),
    [openSettingsOverlay],
  );

  const openShortcutHelp = useCallback(
    () => openShortcuts(REPLACE),
    [openShortcuts],
  );

  const openTour = useCallback(() => {
    useUIStore.getState().openTour();
  }, []);

  const exportBackup = useCallback(() => {
    const state = useNoteStore.getState();
    const hasVisibleNotebooks = state.notebooks.some(
      (notebook) => notebook.deletedAt === null,
    );
    if (!hasVisibleNotebooks) return;

    try {
      downloadBackupFile(state.notebooks, state.tags);
      toast.success(t("errors.exportSuccess"));
    } catch {
      toast.error(t("errors.exportFailed"));
    }
  }, [t]);

  const commands = useMemo(
    () =>
      createCommands({
        t,
        theme,
        notebooks,
        hasActiveTags: activeTags.length > 0,
        createNote,
        createNotebook: onCreateNotebook,
        toggleTheme,
        exportBackup,
        openSettings,
        navigate,
        selectNotebook,
        openShortcutHelp,
        openTour,
        clearTagFilter: clearTags,
      }),
    [
      t,
      theme,
      notebooks,
      activeTags.length,
      createNote,
      onCreateNotebook,
      toggleTheme,
      exportBackup,
      openSettings,
      navigate,
      selectNotebook,
      openShortcutHelp,
      openTour,
      clearTags,
    ],
  );

  const filteredCommands = useMemo(
    () => filterCommands(commands, parsedQuery.query),
    [commands, parsedQuery.query],
  );
  const visibleCommands =
    parsedQuery.commandOnly || parsedQuery.query.length === 0
      ? filteredCommands
      : filteredCommands.slice(0, 5);

  const itemCount = visibleCommands.length + results.length;

  const commandGroups = useMemo(() => {
    const groups = new Map<PaletteCommand["group"], PaletteCommand[]>();

    visibleCommands.forEach((command) => {
      const existing = groups.get(command.group);
      if (existing) existing.push(command);
      else groups.set(command.group, [command]);
    });

    return [...groups.entries()];
  }, [visibleCommands]);

  const showEmpty = itemCount === 0 && !isAwaitingResults;

  const updateHistory = useCallback((next: string[]) => {
    setRecentSearches(next);
    writeSearchHistory(next);
  }, []);

  const rememberSearch = useCallback(
    (value: string) => {
      if (!value) return;
      updateHistory(addSearchHistoryEntry(recentSearches, value));
    },
    [recentSearches, updateHistory],
  );

  const removeRecent = (value: string) => {
    updateHistory(removeSearchHistoryEntry(recentSearches, value));
  };

  const applyRecentSearch = (value: string) => {
    setQuery(value);
    inputRef.current?.focus();
  };

  const runCommand = useCallback(
    (command: PaletteCommand) => {
      if (command.disabled) return;
      if (command.closeOnRun === false) {
        command.run();
        return;
      }
      onClose();
      command.run();
    },
    [onClose],
  );

  const openResult = useCallback(
    (result: SearchResult) => {
      rememberSearch(query.trim());
      onOpenNote(result.note);
    },
    [onOpenNote, query, rememberSearch],
  );

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useActionHotkey("closeModal", onClose, { enableOnFormTags: true });
  useActionHotkey("openSearch", onClose, { enableOnFormTags: true });

  return (
    <Dialog
      contentClassName="search-overlay"
      contentProps={{
        onMouseDown: (event) => {
          if (event.target === event.currentTarget) onClose();
        },
      }}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogTitle className="visually-hidden">
        {t("commands.title")}
      </DialogTitle>
      <Command
        className="search-palette command-palette"
        label={t("commands.title")}
        shouldFilter={false}
        loop
      >
        <div className="search-input-row">
          <Icon
            name={parsedQuery.commandOnly ? "keyboard_command_key" : "search"}
          />
          <Command.Input
            ref={inputRef}
            className="search-input text-body-large"
            placeholder={t("commands.placeholder")}
            value={query}
            onValueChange={setQuery}
          />
          <kbd className="search-kbd text-label-large">Esc</kbd>
        </div>

        <Command.List className="command-body custom-scrollbar">
          {commandGroups.map(([group, groupCommands]) => (
            <Command.Group key={group} heading={t(COMMAND_GROUP_LABELS[group])}>
              {groupCommands.map((command) => {
                const isDisabled = command.disabled === true;

                return (
                  <Command.Item
                    key={command.id}
                    value={`command:${command.id}`}
                    disabled={isDisabled}
                    className={clsx(
                      "search-result command-result",
                      isDisabled && "is-disabled",
                    )}
                    onSelect={() => runCommand(command)}
                  >
                    <Icon name={command.icon} className="command-icon" />
                    <span className="command-text">
                      <span className="command-label text-body-large">
                        {command.label}
                      </span>
                      {command.description && (
                        <span className="command-description text-body-small">
                          {command.description}
                        </span>
                      )}
                    </span>
                    {command.shortcut && (
                      <kbd className="search-kbd command-kbd text-label-large">
                        {formatChord(shortcuts[command.shortcut])}
                      </kbd>
                    )}
                  </Command.Item>
                );
              })}
            </Command.Group>
          ))}

          {results.length > 0 && (
            <Command.Group heading={t("commands.notes")}>
              {results.map((result) => (
                <NoteResultItem
                  key={result.note.id}
                  result={result}
                  onSelect={openResult}
                />
              ))}
            </Command.Group>
          )}

          {showEmpty && (
            <Command.Empty className="search-empty">
              <Icon name="search_off" />
              <div className="text-body-large">
                {t("commands.empty", {
                  query: parsedQuery.query || query.trim(),
                })}
              </div>
            </Command.Empty>
          )}

          {isIdle && recentSearches.length > 0 && (
            <RecentSearches
              searches={recentSearches}
              onApply={applyRecentSearch}
              onRemove={removeRecent}
              onClear={() => updateHistory([])}
            />
          )}
        </Command.List>

        {!showEmpty && (
          <div className="search-footer text-label-large">
            {isIdle
              ? t("commands.hint")
              : isAwaitingResults
                ? isIndexing
                  ? t("search.indexing")
                  : t("search.searching")
                : t("search.resultCount", { count: itemCount })}
          </div>
        )}
      </Command>
    </Dialog>
  );
};
