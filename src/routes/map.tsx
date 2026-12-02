import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { TopBar } from "@/components/game/TopBar";
import { LevelsTabs } from "@/components/game/LevelsTabs";
import { ProgressMap } from "@/components/game/ProgressMap";
import { INJECTION_TYPES } from "@/game/config/injectionTypes";
import { DIFFICULTIES } from "@/game/config/difficulties";
import { GAME_NAME } from "@/game/config/chat";
import { buildProgressMap, pickUnitIndex } from "@/game/map";
import { useProgress } from "@/game/progress";

export const Route = createFileRoute("/map")({
  head: () => ({
    meta: [
      { title: `Map | ${GAME_NAME}` },
      { name: "description", content: "See how far you've come through every attack." },
      { property: "og:title", content: `Map | ${GAME_NAME}` },
      { property: "og:description", content: "See how far you've come through every attack." },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { unit?: string } =>
    typeof search["unit"] === "string" ? { unit: search["unit"] } : {},
  component: MapPage,
});

function MapPage() {
  const { catalog } = Route.useRouteContext();
  const { completed, accepted, ready } = useProgress();
  const { unit } = Route.useSearch();
  const nav = useNavigate();
  useEffect(() => {
    if (ready && !accepted) nav({ to: "/" });
  }, [ready, accepted, nav]);

  const units = useMemo(
    () => buildProgressMap(catalog, INJECTION_TYPES, DIFFICULTIES, completed),
    [catalog, completed],
  );
  const index = pickUnitIndex(units, unit);

  return (
    <>
      <TopBar completed={completed.length} total={catalog.length} />
      <main className="mx-auto max-w-6xl animate-in px-5 py-10 duration-300 fade-in sm:px-8 sm:py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-extrabold tracking-[-0.025em]">Your map</h1>
            <p className="mt-3 max-w-[40rem] text-ink-soft">
              One attack at a time. Every stop is open, but the trail marks where to go next. Use
              the arrows, the dots or your ← → keys to switch attacks.
            </p>
          </div>
          <LevelsTabs />
        </div>
        {/* Wait for saved progress so the map opens on the right unit without sliding. */}
        <div className="mt-10">
          {ready && (
            <ProgressMap
              units={units}
              index={index}
              onSelect={(i) =>
                nav({
                  to: "/map",
                  search: { unit: units[i]?.type.id ?? "" },
                  replace: true,
                  resetScroll: false,
                })
              }
            />
          )}
        </div>
      </main>
    </>
  );
}
