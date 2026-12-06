import { clsx } from "clsx";
import { useCombobox } from "downshift";
import {
  useMemo,
  useState,
  type KeyboardEvent,
  type SyntheticEvent,
} from "react";
import { useTranslation } from "react-i18next";
import { addTag, hasTag, removeTag } from "@/shared/lib/tags";
import { Icon } from "@/shared/ui/Icon";

const MAX_SUGGESTIONS = 8;

interface NoteTagsProps {
  tags: string[];
  suggestions: string[];
  tagUsage: Record<string, number>;
  onChange: (tags: string[]) => void;
  onCreateTag: (tag: string) => void;
  onDeleteTag: (tag: string) => void;
}

const preventDownshiftDefault = (event: SyntheticEvent) => {
  (
    event.nativeEvent as Event & { preventDownshiftDefault?: boolean }
  ).preventDownshiftDefault = true;
};

export const NoteTags = ({
  tags,
  suggestions,
  tagUsage,
  onChange,
  onCreateTag,
  onDeleteTag,
}: NoteTagsProps) => {
  const { t } = useTranslation();
  const [input, setInput] = useState("");

  const matches = useMemo(() => {
    const query = input.trim().toLowerCase();
    return suggestions
      .filter((tag) => {
        if (hasTag(tags, tag)) return false;
        return query ? tag.toLowerCase().includes(query) : true;
      })
      .slice(0, MAX_SUGGESTIONS);
  }, [suggestions, tags, input]);

  const {
    isOpen,
    highlightedIndex,
    getInputProps,
    getItemProps,
    getMenuProps,
    openMenu,
    closeMenu,
  } = useCombobox({
    items: matches,
    inputValue: input,
    defaultHighlightedIndex: 0,
    onInputValueChange: ({ inputValue }) => setInput(inputValue ?? ""),
  });

  const commit = (raw: string) => {
    if (!raw.trim()) return;
    onCreateTag(raw);
    onChange(addTag(tags, raw));
    setInput("");
    closeMenu();
  };

  const handleDeleteTag = (tag: string) => {
    onDeleteTag(tag);
    onChange(removeTag(tags, tag));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      preventDownshiftDefault(event);
      // The menu can be open with a highlighted index while `matches` is empty
      // (for example a brand-new tag), so fall back to the typed input.
      const suggestion =
        (isOpen && highlightedIndex >= 0 ? matches[highlightedIndex] : null) ??
        input;
      commit(suggestion);
      return;
    }

    if (event.key === ",") {
      event.preventDefault();
      preventDownshiftDefault(event);
      if (input.trim()) commit(input);
      return;
    }

    if (event.key === "Backspace" && input === "" && tags.length > 0) {
      event.preventDefault();
      preventDownshiftDefault(event);
      onChange(tags.slice(0, -1));
      return;
    }

    if (event.key === "Escape" && isOpen) {
      event.stopPropagation();
      preventDownshiftDefault(event);
      closeMenu();
    }
  };

  const showSuggestions = isOpen && matches.length > 0;
  // Downshift expects the menu getter to be applied on every render, even when
  // the list is hidden, so keep the element mounted and hide it instead.
  const menuProps = getMenuProps({ "aria-label": t("tags.suggestions") });

  return (
    <div className="tag-editor">
      <div className="tag-input-row">
        <Icon name="label" className="tag-input-icon" />
        {tags.map((tag) => (
          <span key={tag} className="tag-chip">
            <span className="text-label-large">#{tag}</span>
            <button
              type="button"
              className="tag-chip-remove"
              aria-label={t("tags.removeTag", { tag })}
              onClick={() => onChange(removeTag(tags, tag))}
            >
              <Icon name="close" />
            </button>
          </span>
        ))}
        <input
          type="text"
          className="tag-input"
          placeholder={tags.length === 0 ? t("tags.addPlaceholder") : undefined}
          {...getInputProps({
            "aria-label": t("tags.addLabel"),
            "aria-expanded": showSuggestions,
            onFocus: () => openMenu(),
            onClick: (event) => {
              preventDownshiftDefault(event);
              openMenu();
            },
            onKeyDown: handleKeyDown,
          })}
        />
      </div>

      <ul
        {...menuProps}
        hidden={!showSuggestions}
        className="tag-suggestions custom-scrollbar"
      >
        {showSuggestions &&
          matches.map((tag, index) => {
            const usage = tagUsage[tag.toLowerCase()] ?? 0;

            return (
              <li
                key={tag}
                {...getItemProps({
                  item: tag,
                  index,
                  onClick: (event) => {
                    preventDownshiftDefault(event);
                    commit(tag);
                  },
                })}
              >
                <div
                  className={clsx(
                    "tag-suggestion-row",
                    index === highlightedIndex && "active",
                  )}
                >
                  <button type="button" className="tag-suggestion">
                    <Icon name="label" />
                    <span className="text-label-large">{tag}</span>
                    <span className="tag-suggestion-count text-label-small">
                      {t("tags.noteCount", { count: usage })}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="tag-suggestion-delete"
                    aria-label={t("tags.deleteTag", { tag })}
                    title={t("tags.deleteTag", { tag })}
                    onClick={(event) => {
                      event.stopPropagation();
                      handleDeleteTag(tag);
                    }}
                  >
                    <Icon name="delete" />
                    <div className="state-layer" />
                  </button>
                </div>
              </li>
            );
          })}
      </ul>
    </div>
  );
};
