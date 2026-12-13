import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Bot, Gamepad2, RotateCcw, SearchX, WifiOff, X } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import SettingsDialog from "@/components/SettingsDialog";
import FeaturedCard from "@/components/games/FeaturedCard";
import GameCard from "@/components/games/GameCard";
import {
  CATEGORIES,
  FEATURED_IDS,
  GAMES,
  GAME_COUNT,
  countByCategory,
  getGame,
} from "@/lib/games/registry";
import { getAllBest, getPrefs, getRecent } from "@/lib/storage";

const COUNT_WORD = GAME_COUNT === 18 ? "Eighteen" : String(GAME_COUNT);
const BOT_GAMES = GAMES.filter((g) => /bot/i.test(g.mode)).length;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "GameHub — 18 offline 2D games" },
      {
        name: "description",
        content:
          "A personal, offline-first 2D arcade: chess, ludo, arcade runs, puzzles and word games. No accounts, no internet required.",
      },
    ],
  }),
  component: LibraryPage,
});

function LibraryPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [recent, setRecent] = useState([]);
  const [best, setBest] = useState({});
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    setRecent(getRecent());
    setBest(getAllBest());
    const prefs = getPrefs();
    document.documentElement.classList.toggle("motion-off", !prefs.motion);
  }, []);

  const counts = useMemo(() => countByCategory(), []);
  const featured = FEATURED_IDS.map(getGame).filter(Boolean);
  const recentGames = recent.map(getGame).filter(Boolean).slice(0, 5);

  const query = search.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      GAMES.filter((g) => {
        const inCategory = category === "all" || g.category === category;
        const inSearch =
          !query ||
          g.title.toLowerCase().includes(query) ||
          g.description.toLowerCase().includes(query);
        return inCategory && inSearch;
      }),
    [category, query]
  );

  const showFeatured = category === "all" && !query;

  const resetFilters = () => {
    setSearch("");
    setCategory("all");
  };

  return (
    <div className="min-h-screen">
      <SiteHeader
        search={search}
        onSearch={setSearch}
        onOpenSettings={() => setSettingsOpen(true)}
      />
      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        onChanged={(prefs) => document.documentElement.classList.toggle("motion-off", !prefs.motion)}
      />

      <main className="mx-auto max-w-[1380px] px-4 pb-20 sm:px-6 lg:px-10">
        {/* Hero */}
        <section className="grid gap-10 border-b border-white/[0.07] py-10 lg:grid-cols-[1.5fr_0.5fr] lg:items-end lg:py-14">
          <div className="gh-rise">
            <p className="eyebrow flex items-center gap-2">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" />
              Personal 2D arcade
            </p>
            <h1 className="mt-4 font-display text-[clamp(2.6rem,7vw,5.4rem)] font-bold leading-[0.9] tracking-[-0.045em]">
              {COUNT_WORD} games.
              <br />
              <span className="text-primary">Zero internet.</span>
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              A quiet little collection for short breaks — full-rules chess and ludo, arcade runs,
              puzzles and word games. Every game, bot and score runs on this device.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {[
                { icon: WifiOff, label: "Works offline" },
                { icon: Gamepad2, label: "No accounts" },
                { icon: Bot, label: "Local bots" },
              ].map(({ icon: Icon, label }) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground"
                >
                  <Icon className="h-3.5 w-3.5" /> {label}
                </span>
              ))}
            </div>
          </div>

          <dl className="gh-rise grid grid-cols-3 gap-3 lg:grid-cols-1" style={{ animationDelay: "90ms" }}>
            {[
              { value: GAME_COUNT, label: "Games installed" },
              { value: "0", label: "Accounts, ads, tracking" },
              { value: BOT_GAMES, label: "Games with bots" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-md border border-white/[0.07] bg-white/[0.025] p-3 lg:flex lg:items-baseline lg:justify-between lg:gap-4 lg:p-4"
              >
                <dd className="stat-num text-primary lg:order-2">{stat.value}</dd>
                <dt className="mt-1 text-[10px] font-semibold uppercase leading-tight tracking-[0.14em] text-muted-foreground lg:mt-0 lg:order-1">
                  {stat.label}
                </dt>
              </div>
            ))}
          </dl>
        </section>

        {/* Continue playing */}
        {recentGames.length > 0 && (
          <section className="flex flex-wrap items-center gap-2 border-b border-white/[0.07] py-4">
            <span className="mr-1 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
              Continue
            </span>
            {recentGames.map((g) => (
              <Link
                key={g.id}
                to="/play/$gameId"
                params={{ gameId: g.id }}
                className="focusable inline-flex items-center gap-2 rounded-sm border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-foreground/90 transition-colors hover:border-white/20 hover:bg-white/[0.06]"
              >
                <span className="h-2 w-2 rounded-full" style={{ background: g.accent }} />
                {g.title}
              </Link>
            ))}
          </section>
        )}

        <div className="grid gap-10 pt-8 lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-12 lg:pt-10">
          {/* Editorial filters */}
          <aside className="hidden lg:block">
            <div className="sticky top-24">
              <p className="eyebrow mb-4">Browse</p>
              <nav className="flex flex-col items-start" aria-label="Filter games by genre">
                {CATEGORIES.map((cat) => {
                  const active = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      aria-pressed={active}
                      className={`focusable group flex items-baseline gap-1 rounded-sm text-left font-display text-[30px] font-semibold leading-[1.16] tracking-[-0.035em] transition-colors ${
                        active ? "text-foreground" : "text-white/30 hover:text-white/60"
                      }`}
                    >
                      <span>{cat.label},</span>
                      <span className={`text-[10px] font-bold tabular-nums tracking-normal ${active ? "text-primary" : "text-white/25"}`}>
                        {counts[cat.id] || 0}
                      </span>
                    </button>
                  );
                })}
              </nav>
              <p className="mt-6 max-w-[16ch] text-[11px] leading-relaxed text-muted-foreground/70">
                All 18 games ship with the app. Nothing downloads at play time.
              </p>
            </div>
          </aside>

          <div className="min-w-0">
            {/* Mobile filters */}
            <div className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar lg:hidden">
              {CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    aria-pressed={active}
                    className={`focusable shrink-0 rounded-sm border px-3 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-white/10 bg-white/[0.03] text-muted-foreground"
                    }`}
                  >
                    {cat.label}
                    <span className={`ml-1.5 text-[10px] ${active ? "text-[rgba(20,16,6,0.6)]" : "text-muted-foreground/60"}`}>
                      {counts[cat.id] || 0}
                    </span>
                  </button>
                );
              })}
            </div>

            {showFeatured && (
              <section className="mb-10">
                <div className="mb-3 flex items-end justify-between">
                  <h2 className="font-display text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    Start here
                  </h2>
                  <span className="text-[11px] text-muted-foreground/60">Two deep games</span>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {featured.map((game) => (
                    <FeaturedCard key={game.id} game={game} best={best[game.id]} />
                  ))}
                </div>
              </section>
            )}

            <section aria-labelledby="library-heading">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                <h2 id="library-heading" className="font-display text-xl font-semibold tracking-tight">
                  {query ? "Search results" : category === "all" ? "The whole library" : CATEGORIES.find((c) => c.id === category)?.label}
                </h2>
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  {filtered.length} of {GAME_COUNT} games
                  {(query || category !== "all") && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="focusable ml-3 inline-flex items-center gap-1 rounded-sm text-primary hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" /> Reset
                    </button>
                  )}
                </p>
              </div>

              {filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-white/15 bg-white/[0.02] px-6 py-16 text-center">
                  <SearchX className="h-8 w-8 text-muted-foreground" />
                  <h3 className="mt-4 font-display text-lg font-semibold">Nothing matches “{search}”</h3>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                    Try a shorter word, or clear the filter to see all {GAME_COUNT} games.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="focusable mt-5 inline-flex items-center gap-2 rounded-sm bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
                  >
                    <X className="h-4 w-4" /> Clear search
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {filtered.map((game, i) => (
                    <GameCard key={game.id} game={game} index={i} />
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      <footer className="border-t border-white/[0.07]">
        <div className="mx-auto flex max-w-[1380px] flex-col gap-2 px-4 py-8 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
          <p>GameHub · a personal 2D collection. Scores and settings stay in this browser.</p>
          <p className="text-muted-foreground/60">No accounts · No ads · No network play</p>
        </div>
      </footer>
    </div>
  );
}