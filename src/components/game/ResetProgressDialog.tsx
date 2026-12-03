import { useRef, useState } from "react";
import { TriangleAlert } from "lucide-react";
import { useDialog } from "@/hooks/use-dialog";

/** Length of the exit animation; the timer is a fallback if animationend never fires. */
const EXIT_MS = 200;

/** Asks before wiping solved levels. Cancel comes first so it takes the initial focus. */
export function ResetProgressDialog({
  solved,
  onConfirm,
  onClose,
}: {
  solved: number;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const [closing, setClosing] = useState(false);
  const done = useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    onClose();
  };
  const requestClose = () => {
    if (closing) return;
    setClosing(true);
    setTimeout(finish, EXIT_MS + 80);
  };
  const ref = useDialog<HTMLDivElement>(requestClose);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 ${
        closing ? "animate-out duration-200 fade-out" : "animate-in duration-200 fade-in"
      }`}
      style={{ animationFillMode: "forwards" }}
      onClick={requestClose}
    >
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="reset-title"
        aria-describedby="reset-desc"
        className={`sheet w-full max-w-md border-alarm/50 p-6 shadow-[0_12px_40px_-12px_rgb(0_0_0/0.6)] sm:p-8 ${
          closing
            ? "animate-out duration-200 ease-in fade-out zoom-out-95 slide-out-to-bottom-3"
            : "animate-in duration-300 ease-out fade-in zoom-in-95 slide-in-from-bottom-3"
        }`}
        style={{ animationFillMode: "forwards" }}
        onClick={(e) => e.stopPropagation()}
        onAnimationEnd={(e) => {
          if (closing && e.target === e.currentTarget) finish();
        }}
      >
        <h2 id="reset-title" className="flex items-center gap-2 text-2xl font-extrabold">
          <TriangleAlert className="h-6 w-6 shrink-0 text-alarm" aria-hidden="true" />
          Reset your progress?
        </h2>
        <div id="reset-desc" className="mt-3 space-y-2 text-ink-soft">
          <p>
            This marks{" "}
            <span className="font-semibold text-ink">
              {solved === 1 ? "your 1 solved level" : `all ${solved} solved levels`}
            </span>{" "}
            as unsolved, on the list and on the map.
          </p>
          <p className="text-alarm">It can't be undone.</p>
        </div>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn-line" onClick={requestClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-alarm"
            onClick={() => {
              onConfirm();
              requestClose();
            }}
          >
            Reset progress
          </button>
        </div>
      </div>
    </div>
  );
}
