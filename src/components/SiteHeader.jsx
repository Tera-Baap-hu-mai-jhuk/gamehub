import { Link } from "@tanstack/react-router";
import { Gamepad2, Search, Settings, X } from "lucide-react";
import { GAME_COUNT } from "@/lib/games/registry";

export default function SiteHeader({ search, onSearch, onOpenSettings, showSearch = true }) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#0A0E16]/85 backdrop-blur-xl">
      <div className="mx-auto grid max-w-[1380px] grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6 md:grid-cols-[minmax(0,1fr)_minmax(0,440px)_minmax(0,1fr)] md:py-4 lg:px-10">
        <Link to="/" className="focusable flex min-w-0 items-center gap-3 justify-self-start rounded-sm" aria-label="GameHub library">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-sm bg-primary text-primary-foreground">
            <Gamepad2 className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="block font-display text-[17px] font-bold leading-none tracking-tight">GameHub</span>
            <span className="mt-1 block text-[9px] font-semibold uppercase tracking-[0.24em] text-muted-foreground">
              Local arcade · {GAME_COUNT} games
            </span>
          </span>
        </Link>

        {showSearch && (
          <div className="col-span-2 md:col-span-1 md:justify-self-center md:w-full" role="search">
            <div className="relative flex items-center">
              <input
                value={search}
                onChange={(e) => onSearch(e.target.value)}
                type="search"
                placeholder="Search the library"
                aria-label="Search games by title or description"
                autoComplete="off"
                className="sharp-field h-11 w-full rounded-sm bg-white/[0.06] pl-4 pr-24 text-foreground placeholder:text-muted-foreground/70 focus:bg-white/[0.09] [&::-webkit-search-cancel-button]:hidden"
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => onSearch("")}
                  aria-label="Clear search"
                  className="focusable absolute right-11 grid h-8 w-8 place-items-center rounded-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
              <span className="pointer-events-none absolute right-0 grid h-11 w-11 place-items-center rounded-r-sm bg-primary text-primary-foreground">
                <Search className="h-4 w-4" />
              </span>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 justify-self-end">
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            className="focusable grid h-10 w-10 place-items-center rounded-sm border border-white/[0.08] bg-white/[0.03] text-muted-foreground transition-colors hover:border-white/20 hover:text-foreground"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}