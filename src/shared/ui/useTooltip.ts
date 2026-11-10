import {
  autoUpdate,
  flip,
  offset,
  shift,
  useDismiss,
  useFloating,
  useFocus,
  useHover,
  useInteractions,
  useRole,
} from "@floating-ui/react";
import { useCallback, useState } from "react";

const GAP = 4;
const VIEWPORT_PADDING = 8;

/**
 * Wires a hover/focus tooltip to an anchor element. Returns the floating refs,
 * positioning styles, and the prop getters to spread on the trigger and the
 * tooltip itself. Pass the label so an empty label disables the interactions.
 */
export const useTooltip = (label?: string) => {
  const enabled = Boolean(label);
  const [open, setOpen] = useState(false);

  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    placement: "bottom",
    whileElementsMounted: autoUpdate,
    middleware: [offset(GAP), flip(), shift({ padding: VIEWPORT_PADDING })],
  });

  const hover = useHover(context, { enabled });
  const focus = useFocus(context, { enabled });
  const dismiss = useDismiss(context, { enabled });
  const role = useRole(context, { role: "tooltip", enabled });

  const { getReferenceProps, getFloatingProps } = useInteractions([
    hover,
    focus,
    dismiss,
    role,
  ]);

  const setReference = useCallback(
    (node: Element | null) => refs.setReference(node),
    [refs],
  );

  const setFloating = useCallback(
    (node: HTMLElement | null) => refs.setFloating(node),
    [refs],
  );

  return {
    open: enabled && open,
    setReference,
    setFloating,
    floatingStyles,
    getReferenceProps,
    getFloatingProps,
  };
};
