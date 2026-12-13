import { cn } from "@/lib/utils";

export function Hud({ items, children }) {
  return (
    <div className="mb-2 flex flex-wrap items-center gap-2">
      {items.map((item) => (
        <span
          key={item.label}
          className="inline-flex items-baseline gap-1.5 rounded-sm border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5"
        >
          <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{item.label}</span>
          <span className="font-display text-sm font-bold tabular-nums text-foreground">{item.value}</span>
        </span>
      ))}
      <div className="ml-auto flex items-center gap-1.5">{children}</div>
    </div>
  );
}

export function Overlay({ show, title, subtitle, actionLabel, onAction, children }) {
  if (!show) return null;
  return (
    <div className="absolute inset-0 z-10 grid place-items-center bg-[#070A10]/80 p-4 text-center backdrop-blur-[2px]">
      <div>
        <p className="font-display text-2xl font-bold tracking-tight">{title}</p>
        {subtitle && <p className="mt-1.5 max-w-[34ch] text-sm text-muted-foreground">{subtitle}</p>}
        {children}
        {actionLabel && (
          <button
            type="button"
            onClick={onAction}
            className="focusable mt-4 rounded-sm bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90"
          >
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}

export function Dpad({ onDir, className }) {
  const btn =
    "focusable grid h-11 w-11 place-items-center rounded-sm border border-white/15 bg-white/[0.05] text-foreground active:bg-primary active:text-primary-foreground";
  return (
    <div className={cn("mx-auto grid w-max grid-cols-3 grid-rows-2 gap-1.5", className)}>
      <span />
      <button type="button" className={btn} aria-label="Up" onClick={() => onDir("up")}>
        ▲
      </button>
      <span />
      <button type="button" className={btn} aria-label="Left" onClick={() => onDir("left")}>
        ◀
      </button>
      <button type="button" className={btn} aria-label="Down" onClick={() => onDir("down")}>
        ▼
      </button>
      <button type="button" className={btn} aria-label="Right" onClick={() => onDir("right")}>
        ▶
      </button>
    </div>
  );
}

export function MiniBtn({ children, onClick, disabled, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="focusable inline-flex h-8 items-center gap-1.5 rounded-sm border border-white/10 bg-white/[0.03] px-2.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
    >
      {children}
    </button>
  );
}