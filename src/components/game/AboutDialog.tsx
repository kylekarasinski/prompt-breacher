import { useRef, useState } from "react";
import { X } from "lucide-react";
import { SafetyNote, INTRO_TEXT } from "./SafetyNote";
import { useDialog } from "@/hooks/use-dialog";

/** Length of the exit animation; the timer is a fallback if animationend never fires. */
const EXIT_MS = 200;

export function AboutDialog({ onClose }: { onClose: () => void }) {
  const [closing, setClosing] = useState(false);
  const done = useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    onClose();
  };
  // Play the exit animation first, then unmount.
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
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-title"
        className={`sheet max-h-[90vh] w-full max-w-lg overflow-y-auto p-6 shadow-[0_12px_40px_-12px_rgb(0_0_0/0.6)] sm:p-8 ${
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
        <div className="flex items-start justify-between gap-4">
          <h2 id="about-title" className="text-2xl font-extrabold">
            About this game
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={requestClose}
            className="-m-1 p-1 text-ink-soft transition-[color,transform] duration-200 hover:rotate-90 hover:text-accent"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-3 text-ink-soft">{INTRO_TEXT}</p>
        <SafetyNote />
        <button type="button" className="btn-ink mt-6 w-full" onClick={requestClose}>
          Back to the game
        </button>
      </div>
    </div>
  );
}
