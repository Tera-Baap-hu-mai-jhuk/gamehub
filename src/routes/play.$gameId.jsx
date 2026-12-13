import { useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Gamepad2 } from "lucide-react";
import GameShell from "@/components/games/GameShell";
import GAME_VIEWS from "@/components/games";
import { getGame } from "@/lib/games/registry";
import { HELP } from "@/lib/games/help";
import { addRecent } from "@/lib/storage";

export const Route = createFileRoute("/play/$gameId")({
  head: ({ params }) => {
    const game = getGame(params?.gameId);
    return {
      meta: [
        { title: game ? `${game.title} · GameHub` : "Game · GameHub" },
        {
          name: "description",
          content: game ? game.description : "A personal, offline-first 2D game library.",
        },
      ],
    };
  },
  component: PlayPage,
});

function PlayPage() {
  const { gameId } = Route.useParams();
  const game = getGame(gameId);
  const View = game ? GAME_VIEWS[game.id] : null;

  useEffect(() => {
    if (game) addRecent(game.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId]);

  if (!game || !View) {
    return (
      <div className="grid min-h-screen place-items-center px-6">
        <div className="max-w-md rounded-md border border-white/10 bg-white/[0.03] p-8 text-center">
          <span className="mx-auto grid h-11 w-11 place-items-center rounded-sm bg-primary text-primary-foreground">
            <Gamepad2 className="h-5 w-5" />
          </span>
          <h1 className="mt-4 font-display text-xl font-bold tracking-tight">That game isn’t in the library</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            GameHub ships with exactly eighteen games. Pick one from the library.
          </p>
          <Link
            to="/"
            className="focusable mt-5 inline-flex rounded-sm bg-primary px-4 py-2 text-sm font-bold text-primary-foreground"
          >
            Back to the library
          </Link>
        </div>
      </div>
    );
  }

  return (
    <GameShell game={game} help={HELP[game.id] || []}>
      <View />
    </GameShell>
  );
}