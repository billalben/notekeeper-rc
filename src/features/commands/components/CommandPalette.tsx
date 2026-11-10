import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router";
import { Command } from "cmdk";
import type { RangeTuple } from "fuse.js";
import { useActionHotkey } from "@/shared/hooks/useActionHotkey";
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
import { Icon } from "@/shared/ui/Icon";
import { downloadBackupFile } from "@/shared/lib/export";
import { formatChord } from "@/shared/lib/shortcuts";
import {
  appendOverlay,
  basePath,
  toBaseView,
  withNote,
  withSearch,
} from "@/shared/lib/workspacePaths";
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

type PaletteItem =
  | { kind: "command"; command: PaletteCommand }
  | { kind: "note"; result: SearchResult };

const highlight = (
  text: string,
  ranges: ReadonlyArray<RangeTuple>,
): ReactNode => {
  if (ranges.length === 0) return text;

  const sorted = [...ranges].sort((a, b) => a[0] - b[0]);
  const nodes: ReactNode[] = [];
  let cursor = 0;

  sorted.forEach(([start, end], index) => {
    if (start < cursor) return;
    if (start > cursor) nodes.push(text.slice(cursor, start));
    nodes.push(
      <mark key={index} className="search-highlight">
        {text.slice(start, end + 1)}
      </mark>,
    );
    cursor = end + 1;
  });

  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
};

export const CommandPalette = ({
  activeTags,
  onOpenNote,
  onClose,
  onCreateNotebook,
}: CommandPaletteProps) => {
  const { t } = useTranslation();
  const go = useNavigate();
  const location = useLocation();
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

  const replaceTo = useCallback(
    (to: string) => {
      go(to, { replace: true, state: location.state ?? null });
    },
    [go, location.state],
  );

  const createNote = useCallback(() => {
    replaceTo(withSearch(withNote(location.pathname, "new"), location.search));
  }, [location.pathname, location.search, replaceTo]);

  const navigate = useCallback(
    (view: MainView) => {
      replaceTo(basePath(toBaseView(view)));
    },
    [replaceTo],
  );

  const selectNotebook = useCallback(
    (notebookId: string) => {
      replaceTo(basePath("notebook", notebookId));
    },
    [replaceTo],
  );

  const openSettings = useCallback(
    (section: SettingsSection) => {
      replaceTo(
        appendOverlay(location.pathname, { kind: "settings", section }),
      );
    },
    [location.pathname, replaceTo],
  );

  const openShortcutHelp = useCallback(() => {
    replaceTo(appendOverlay(location.pathname, { kind: "shortcuts" }));
  }, [location.pathname, replaceTo]);

  const openTour = useCallback(() => {
    useUIStore.getState().openTour();
  }, []);

  const clearTagFilter = useCallback(() => {
    replaceTo(location.pathname);
  }, [location.pathname, replaceTo]);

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
        clearTagFilter,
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
      clearTagFilter,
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

  const items = useMemo<PaletteItem[]>(
    () => [
      ...visibleCommands.map((command): PaletteItem => ({
        kind: "command",
        command,
      })),
      ...results.map((result): PaletteItem => ({ kind: "note", result })),
    ],
    [visibleCommands, results],
  );

  const commandGroups = useMemo(() => {
    const groups = new Map<PaletteCommand["group"], PaletteCommand[]>();

    visibleCommands.forEach((command) => {
      const existing = groups.get(command.group);
      if (existing) existing.push(command);
      else groups.set(command.group, [command]);
    });

    return [...groups.entries()];
  }, [visibleCommands]);

  const showEmpty = items.length === 0 && !isAwaitingResults;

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
                    className={`search-result command-result${
                      isDisabled ? " is-disabled" : ""
                    }`}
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
                <Command.Item
                  key={result.note.id}
                  value={`note:${result.note.id}`}
                  className="search-result"
                  onSelect={() => openResult(result)}
                >
                  <div className="search-result-title text-body-large">
                    {highlight(
                      result.note.title || t("common.untitled"),
                      result.titleRanges,
                    )}
                  </div>
                  <div className="search-result-meta text-label-large">
                    <Icon name="folder" />
                    {result.notebookName}
                    {result.note.pinned && (
                      <Icon
                        name="push_pin"
                        label={t("card.pinned")}
                        title={t("card.pinned")}
                      />
                    )}
                    {result.note.favorite && (
                      <Icon
                        name="star"
                        label={t("card.favorite")}
                        title={t("card.favorite")}
                        filled
                      />
                    )}
                  </div>
                  {result.note.tags.length > 0 && (
                    <div className="search-result-tags">
                      {result.note.tags.map((tag) => {
                        const match = result.tagMatches.find(
                          (item) =>
                            item.tag.toLowerCase() === tag.toLowerCase(),
                        );
                        return (
                          <span
                            key={tag}
                            className={`tag-chip search-tag-chip${
                              match ? " active" : ""
                            }`}
                          >
                            <span className="text-label-large">
                              #{match ? highlight(tag, match.ranges) : tag}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  )}
                  {result.snippet && (
                    <div className="search-result-snippet text-body-small">
                      {result.snippet}
                    </div>
                  )}
                </Command.Item>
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
            <div className="search-recent command-recent">
              <div className="search-recent-header text-label-large">
                <span>{t("search.recent")}</span>
                <button
                  type="button"
                  className="search-recent-clear"
                  onClick={() => updateHistory([])}
                >
                  {t("search.clearRecent")}
                </button>
              </div>
              <ul className="search-recent-list">
                {recentSearches.map((recent) => (
                  <li key={recent} className="search-recent-item">
                    <button
                      type="button"
                      className="search-recent-query"
                      onClick={() => applyRecentSearch(recent)}
                    >
                      <Icon name="history" />
                      <span>{recent}</span>
                    </button>
                    <button
                      type="button"
                      className="search-recent-remove"
                      aria-label={t("search.removeRecent", {
                        query: recent,
                      })}
                      title={t("search.removeRecent", { query: recent })}
                      onClick={() => removeRecent(recent)}
                    >
                      <Icon name="close" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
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
                : t("search.resultCount", { count: items.length })}
          </div>
        )}
      </Command>
    </Dialog>
  );
};
