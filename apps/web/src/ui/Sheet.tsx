import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

/** A dialog that slides over the screen: from the bottom on phones, centered on wide screens. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // Only showModal gives the browser's own focus trap, Escape key and backdrop.
  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current.close();
      }}
      className="mt-auto max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-2xl bg-card text-foreground backdrop:bg-foreground/40 min-[900px]:m-auto min-[900px]:max-w-md min-[900px]:rounded-2xl"
    >
      <div className="flex flex-col gap-4 p-5 pb-8">
        <header className="flex items-center justify-between">
          <h2 id={titleId} className="text-lg font-bold">
            {title}
          </h2>
          <button type="button" aria-label="Close" onClick={() => dialog.current?.close()} className="rounded-lg p-2 text-muted-foreground">
            <X size={20} aria-hidden />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
