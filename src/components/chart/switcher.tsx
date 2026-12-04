import { cn } from "cn";
import { InfoTip } from "@/components/info-tip";

/**
 * A row of pills that picks one view of a report section, so the section
 * shows one chart or table at a time instead of stacking them all.
 * `panelId` names the element the choice controls. `info` is a note on the
 * chosen view, behind an info button at the end of the row.
 */
export function Switcher<T extends string>({
  label,
  options,
  value,
  onChange,
  panelId,
  info,
}: {
  /** Names the group for assistive tech, e.g. "Dasha system". */
  label: string;
  options: readonly { value: T; label: string; hint?: string }[];
  value: T;
  onChange: (value: T) => void;
  panelId: string;
  info?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* The info button sits outside the tablist, which may hold only tabs. */}
      <div role="tablist" aria-label={label} className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={panelId}
              onClick={() => onChange(option.value)}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors duration-150 ease-out",
                active
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted",
              )}
            >
              {option.label}
              {option.hint ? (
                <span className="font-mono text-xs font-normal opacity-70">
                  {option.hint}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      {info ? (
        <InfoTip label={options.find((option) => option.value === value)?.label ?? label}>
          {info}
        </InfoTip>
      ) : null}
    </div>
  );
}
