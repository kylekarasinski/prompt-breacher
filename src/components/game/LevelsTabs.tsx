import { Link } from "@tanstack/react-router";
import { List, Map } from "lucide-react";

/** Switches between the level list and the progress map. */
export function LevelsTabs() {
  return (
    <nav aria-label="Level views" className="sheet inline-flex gap-1 p-1">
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
