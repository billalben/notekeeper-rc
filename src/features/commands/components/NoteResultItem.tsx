import { clsx } from "clsx";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Command } from "cmdk";
import type { RangeTuple } from "fuse.js";
import type { SearchResult } from "@/features/search/lib/search";
import { Icon } from "@/shared/ui/Icon";

/** Wrap Fuse.js match ranges (inclusive end) in `<mark>` elements. */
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

interface NoteResultItemProps {
  result: SearchResult;
  onSelect: (result: SearchResult) => void;
}

/** One note search hit in the command palette, with matches highlighted. */
export const NoteResultItem = ({ result, onSelect }: NoteResultItemProps) => {
  const { t } = useTranslation();
  const { note } = result;

  return (
    <Command.Item
      value={`note:${note.id}`}
      className="search-result"
      onSelect={() => onSelect(result)}
    >
      <div className="search-result-title text-body-large">
        {highlight(note.title || t("common.untitled"), result.titleRanges)}
      </div>
      <div className="search-result-meta text-label-large">
        <Icon name="folder" />
        {result.notebookName}
        {note.pinned && (
          <Icon
            name="push_pin"
            label={t("card.pinned")}
            title={t("card.pinned")}
          />
        )}
        {note.favorite && (
          <Icon
            name="star"
            label={t("card.favorite")}
            title={t("card.favorite")}
            filled
          />
        )}
      </div>
      {note.tags.length > 0 && (
        <div className="search-result-tags">
          {note.tags.map((tag) => {
            const match = result.tagMatches.find(
              (item) => item.tag.toLowerCase() === tag.toLowerCase(),
            );
            return (
              <span
                key={tag}
                className={clsx("tag-chip search-tag-chip", match && "active")}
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
  );
};
