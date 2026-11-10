import {
  BASE_VIEWS,
  basePath,
  isSettingsSection,
} from "@/shared/lib/workspacePaths";
import type { BaseView } from "@/shared/types/route";

const decode = (value: string): string => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

const normalize = (hash: string): string | null => {
  if (!hash || hash === "#") return null;

  const withoutHash = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!withoutHash) return null;

  const withSlash = withoutHash.startsWith("/")
    ? withoutHash
    : `/${withoutHash}`;
  return withSlash.replace(/\/+$/, "") || "/";
};

const appendOverlay = (root: string, segments: string[]): string => {
  const key = segments[0];

  if (key === "settings") {
    const section = isSettingsSection(segments[1]) ? segments[1] : "general";
    return `${root}/settings/${section}`;
  }
  if (key === "search") return `${root}/search`;
  if (key === "shortcuts") return `${root}/shortcuts`;

  return root;
};

/**
 * Convert a legacy `#/...` route into the equivalent browser path. Returns
 * `null` when the hash is not a route this app understands.
 */
export const legacyHashToPath = (hash: string): string | null => {
  const path = normalize(hash);
  if (path === null) return null;

  const segments = path.split("/").filter(Boolean).map(decode);
  if (segments.length === 0) return "/all";

  const head = segments[0];
  let base: BaseView = "all";
  let notebookId: string | null = null;
  let index = 0;

  if (head === "notebooks") {
    base = "notebook";
    notebookId = segments[1] ?? null;
    index = 2;
  } else if (BASE_VIEWS.includes(head as BaseView) && head !== "notebook") {
    base = head as BaseView;
    index = 1;
  } else if (
    head !== "note" &&
    head !== "settings" &&
    head !== "search" &&
    head !== "shortcuts"
  ) {
    return hash.startsWith("#/") ? "/all" : null;
  }

  const root = basePath(base, notebookId);

  if (segments[index] === "note" && segments[index + 1]) {
    const noteId = segments[index + 1];
    const noteRoot = `${root}/note/${encodeURIComponent(noteId)}`;
    return appendOverlay(noteRoot, segments.slice(index + 2));
  }

  return appendOverlay(root, segments.slice(index));
};

/**
 * Rewrite a legacy hash URL to its browser-path form before the router reads
 * `location`. Returns whether a rewrite happened.
 */
export const redirectLegacyHash = (): boolean => {
  if (typeof window === "undefined") return false;

  const { hash } = window.location;
  if (!hash || hash === "#") return false;

  const path = legacyHashToPath(hash);
  if (!path) return false;

  const url = new URL(window.location.href);
  url.hash = "";
  url.pathname = path;
  window.history.replaceState(
    window.history.state,
    "",
    `${url.pathname}${url.search}`,
  );
  return true;
};
