import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, XCircle } from "lucide-react";
import GAME_VIEWS from "@/components/games";
import { GAMES } from "@/lib/games/registry";
import { runTests } from "@/lib/games/selftest";

export const Route = createFileRoute("/selftest")({
  head: () => ({ meta: [{ title: "Self-test · GameHub" }] }),
  component: SelfTestPage,
});

function SelfTestPage() {
  const [results, setResults] = useState(null);

  useEffect(() => {
    const views = GAMES.map((g) => ({
      group: "Registry",
      name: `Playable view exists for ${g.id}`,
      pass: Boolean(GAME_VIEWS[g.id]),
      detail: GAME_VIEWS[g.id] ? "" : "missing component",
    }));
    const all = [...runTests(), ...views];
    setResults(all);
  }, []);

  const passed = results ? results.filter((r) => r.pass).length : 0;
  const failed = results ? results.length - passed : 0;
  const groups = results
    ? [...new Set(results.map((r) => r.group))]
    : [];

  return (
    <div className="mx-auto max-w-[880px] px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Internal check</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">GameHub self-test</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Rules-engine assertions, run locally in this browser.
          </p>
        </div>
        <Link to="/" className="text-sm font-semibold text-primary hover:underline">
          Back to library
        </Link>
      </div>

      {!results ? (
        <p className="mt-8 text-sm text-muted-foreground">Running assertions…</p>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap gap-3">
            <span className="rounded-sm border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-sm font-semibold text-emerald-300">
              {passed} passed
            </span>
            <span
              className={`rounded-sm border px-3 py-2 text-sm font-semibold ${
                failed
                  ? "border-red-400/30 bg-red-400/10 text-red-300"
                  : "border-white/10 bg-white/[0.03] text-muted-foreground"
              }`}
            >
              {failed} failed
            </span>
          </div>

          <div className="mt-6 space-y-6">
            {groups.map((group) => (
              <section key={group}>
                <h2 className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">{group}</h2>
                <ul className="mt-2 divide-y divide-white/[0.06] rounded-md border border-white/[0.08] bg-white/[0.02]">
                  {results
                    .filter((r) => r.group === group)
                    .map((r) => (
                      <li key={`${group}-${r.name}`} className="flex items-start gap-2 px-3 py-2 text-sm">
                        {r.pass ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                        )}
                        <span className="min-w-0">
                          <span className={r.pass ? "text-foreground" : "text-red-300"}>{r.name}</span>
                          {!r.pass && r.detail && (
                            <span className="mt-0.5 block text-[11px] text-muted-foreground">{r.detail}</span>
                          )}
                        </span>
                      </li>
                    ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}