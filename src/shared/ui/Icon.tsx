import { clsx } from "clsx";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  ArrowRight,
  Bell,
  ChartLine,
  Check,
  ChevronDown,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  CloudOff,
  Code,
  Command,
  Compass,
  Copy,
  Database,
  Download,
  EllipsisVertical,
  FileText,
  FilterX,
  Folder,
  FolderInput,
  FolderPlus,
  FolderX,
  History,
  Info,
  Keyboard,
  List,
  ListChecks,
  Lock,
  Maximize,
  Menu,
  Minimize,
  Moon,
  NotebookText,
  Palette,
  Pencil,
  Pin,
  Plus,
  RotateCcw,
  Search,
  SearchX,
  Settings,
  SlidersHorizontal,
  Square,
  SquareCheck,
  Star,
  Sun,
  Tag,
  Trash2,
  TriangleAlert,
  Upload,
  X,
  type LucideIcon,
} from "lucide-react";

/**
 * Material Symbols names are kept as the canonical keys so existing call sites
 * only need their props typed as {@link IconName}.
 */
const ICONS = {
  add: Plus,
  archive: Archive,
  arrow_back: ArrowLeft,
  arrow_forward: ArrowRight,
  check: Check,
  check_box: SquareCheck,
  check_box_outline_blank: Square,
  check_circle: CircleCheck,
  checklist: ListChecks,
  close: X,
  close_fullscreen: Minimize,
  code: Code,
  content_copy: Copy,
  create_new_folder: FolderPlus,
  dark_mode: Moon,
  database: Database,
  delete: Trash2,
  delete_forever: Trash2,
  description: FileText,
  download: Download,
  drive_file_move: FolderInput,
  edit: Pencil,
  error: CircleAlert,
  expand_more: ChevronDown,
  filter_alt_off: FilterX,
  folder: Folder,
  folder_off: FolderX,
  format_list_bulleted: List,
  history: History,
  info: Info,
  insights: ChartLine,
  keyboard: Keyboard,
  keyboard_arrow_down: ChevronDown,
  keyboard_arrow_up: ChevronUp,
  keyboard_command_key: Command,
  label: Tag,
  light_mode: Sun,
  lock: Lock,
  menu: Menu,
  more_vert: EllipsisVertical,
  note_stack: NotebookText,
  notifications: Bell,
  open_in_full: Maximize,
  palette: Palette,
  push_pin: Pin,
  restart_alt: RotateCcw,
  search: Search,
  search_off: SearchX,
  settings: Settings,
  settings_backup_restore: RotateCcw,
  star: Star,
  star_border: Star,
  sync_problem: CloudOff,
  tour: Compass,
  tune: SlidersHorizontal,
  unarchive: ArchiveRestore,
  upload: Upload,
  warning: TriangleAlert,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

interface IconProps {
  name: IconName;
  className?: string;
  /** Native tooltip; also exposes the icon to assistive tech. */
  title?: string;
  /** Accessible label. When omitted (and no `title`) the icon is decorative. */
  label?: string;
  /** Force the icon out of the accessibility tree even when it has a title. */
  decorative?: boolean;
  filled?: boolean;
}

/**
 * Renders a tree-shaken SVG icon. Decorative by default so it never becomes an
 * unnamed, focusable stop for screen readers.
 */
export const Icon = ({
  name,
  className,
  title,
  label,
  decorative,
  filled = false,
}: IconProps) => {
  const Glyph = ICONS[name];
  const isDecorative = decorative ?? (!title && !label);

  return (
    <Glyph
      className={clsx("icon", className)}
      size="1em"
      fill={filled ? "currentColor" : "none"}
      aria-label={label}
      aria-hidden={isDecorative ? "true" : undefined}
    >
      {title ? <title>{title}</title> : null}
    </Glyph>
  );
};
