import { Link } from "@tanstack/react-router";
import { List, Map } from "lucide-react";

/**
 * Header shared by the level list and the map, so the List / Map switcher sits
 * in exactly the same spot on both. The title wraps rather than pushing the
 * switcher onto its own line on narrow screens.
 */
export function LevelsHeader({ title }: { title: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <h1 className="min-w-0 text-3xl font-extrabold tracking-[-0.025em] sm:text-4xl">{title}</h1>
      <LevelsTabs />
    </div>
  );
}

/** Switches between the level list and the progress map. */
export function LevelsTabs() {
  return (
    <nav aria-label="Level views" className="sheet inline-flex shrink-0 gap-1 p-1">
      <Link to="/levels" className="tab">
        <List className="h-4 w-4" aria-hidden="true" />
        List
      </Link>
      <Link to="/map" className="tab">
        <Map className="h-4 w-4" aria-hidden="true" />
        Map
      </Link>
    </nav>
  );
}
