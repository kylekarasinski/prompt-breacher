import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { TopBar } from "@/components/game/TopBar";
import { LevelTree } from "@/components/game/LevelTree";
import { INJECTION_TYPES } from "@/game/config/injectionTypes";
import { DIFFICULTIES } from "@/game/config/difficulties";
import { GAME_NAME } from "@/game/config/chat";
import { useProgress } from "@/game/progress";
import { mainProgress } from "@/game/completion";
import { buildLevelTree } from "@/game/levelTree";

export const Route = createFileRoute("/levels")({
  head: () => ({
    meta: [
      { title: `Levels | ${GAME_NAME}` },
      { name: "description", content: "Climb the tree: beat each attack to unlock the next." },
      { property: "og:title", content: `Levels | ${GAME_NAME}` },
      {
        property: "og:description",
        content: "Climb the tree: beat each attack to unlock the next.",
      },
    ],
  }),
  component: LevelSelect,
});

function LevelSelect() {
  const { catalog } = Route.useRouteContext();
  const { completed, accepted, ready } = useProgress();
  const nav = useNavigate();
  useEffect(() => {
    if (ready && !accepted) nav({ to: "/" });
  }, [ready, accepted, nav]);

  const tree = useMemo(
    () => buildLevelTree(catalog, INJECTION_TYPES, DIFFICULTIES, completed),
    [catalog, completed],
  );

  return (
    <>
      <TopBar {...mainProgress(catalog, completed)} />
      <main className="mx-auto max-w-6xl animate-in px-5 py-6 duration-300 fade-in sm:px-8 sm:py-8">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Choose a level</h1>
        <p className="mt-3 max-w-176 text-ink-soft">
          Each attack is a branch. Beat a level to unlock the one below it, where the defense that
          stopped you is switched on. Clear every Hard level to unlock the bonus at the root.
        </p>
        {/* Wait for saved progress so nothing flashes as locked. */}
        <div className="mt-10">{ready && <LevelTree tree={tree} />}</div>
      </main>
    </>
  );
}
