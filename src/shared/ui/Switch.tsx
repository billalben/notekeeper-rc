import { clsx } from "clsx";
interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}

export const Switch = ({ checked, onChange, label }: SwitchProps) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    className={clsx("settings-switch", checked && "active")}
    onClick={() => onChange(!checked)}
  >
    <span className="settings-switch-thumb" />
  </button>
);
