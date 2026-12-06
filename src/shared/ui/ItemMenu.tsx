import { clsx } from "clsx";
import { Fragment, type ReactNode } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Icon, type IconName } from "./Icon";

export interface ItemMenuItem {
  key: string;
  label: string;
  icon: IconName;
  onSelect: () => void;
  disabled?: boolean;
  danger?: boolean;
  filled?: boolean;
  separatorBefore?: boolean;
}

interface ItemMenuProps {
  label: string;
  items: ItemMenuItem[];
  children?: ReactNode;
}

export const ItemMenu = ({ label, items, children }: ItemMenuProps) => (
  <DropdownMenu.Root modal={false}>
    <DropdownMenu.Trigger asChild>
      <button
        type="button"
        className="icon-btn small item-menu-trigger"
        aria-label={label}
        onClick={(event) => event.stopPropagation()}
      >
        {children ?? <Icon name="more_vert" />}
        <div className="state-layer" />
      </button>
    </DropdownMenu.Trigger>

    <DropdownMenu.Portal>
      <DropdownMenu.Content
        className="item-menu"
        aria-label={label}
        sideOffset={4}
        align="end"
        collisionPadding={8}
        onClick={(event) => event.stopPropagation()}
      >
        {items.map((item) => (
          <Fragment key={item.key}>
            {item.separatorBefore && (
              <DropdownMenu.Separator className="item-menu-separator" />
            )}
            <DropdownMenu.Item
              className={clsx(
                "item-menu-action",
                item.danger && "danger",
                item.filled && "is-filled",
              )}
              disabled={item.disabled}
              onSelect={item.onSelect}
              onClick={(event) => event.stopPropagation()}
            >
              <Icon name={item.icon} filled={item.filled} />
              <span className="text-label-large">{item.label}</span>
              <div className="state-layer" />
            </DropdownMenu.Item>
          </Fragment>
        ))}
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  </DropdownMenu.Root>
);
