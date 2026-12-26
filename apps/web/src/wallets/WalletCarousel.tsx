import {
  DndContext,
  KeyboardCode,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, horizontalListSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert } from "../components/ui/alert";
import { errorMessage } from "../session";
import { useTRPC } from "../trpc";
import { WalletCard } from "./WalletCard";
import type { Wallet } from "./wallet";

const INSTRUCTIONS = "Press Enter to edit. To move this card, press Space, use the arrow keys, then press Space again. Escape cancels.";

/** The Wallets as cards in a row to swipe through. Dragging one, or pressing and holding it on a phone, moves it. */
export function WalletCarousel({ wallets, onOpen }: { wallets: Wallet[]; onOpen: (wallet: Wallet) => void }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  // Shows the new order at once, until the saved one has loaded.
  const [moved, setMoved] = useState<Wallet[]>();
  const [dragging, setDragging] = useState(false);
  const reorder = useMutation(
    trpc.wallets.reorder.mutationOptions({
      onSettled: async () => {
        await queryClient.invalidateQueries(trpc.wallets.pathFilter());
        setMoved(undefined);
      },
    }),
  );
  const sensors = useSensors(
    // A short distance first, so a click still opens the card.
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    // A hold first, so a swipe still scrolls the row.
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      // Not Enter, which opens the card.
      keyboardCodes: { start: [KeyboardCode.Space], cancel: [KeyboardCode.Esc], end: [KeyboardCode.Space, KeyboardCode.Enter] },
    }),
  );
  const shown = moved ?? wallets;

  function drop({ active, over }: DragEndEvent) {
    setDragging(false);
    if (!over || active.id === over.id) {
      return;
    }
    const placeOf = (id: UniqueIdentifier) => shown.findIndex((wallet) => wallet.id === id);
    const next = arrayMove(shown, placeOf(active.id), placeOf(over.id));
    setMoved(next);
    reorder.mutate({ ids: next.map((wallet) => wallet.id) });
  }

  return (
    <section aria-label="Wallet cards" className="flex min-w-0 flex-col gap-2">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        accessibility={{ announcements: announcementsFor(shown), screenReaderInstructions: { draggable: INSTRUCTIONS } }}
        onDragStart={() => setDragging(true)}
        onDragCancel={() => setDragging(false)}
        onDragEnd={drop}
      >
        <SortableContext items={shown} strategy={horizontalListSortingStrategy} disabled={moved !== undefined}>
          <ul
            // Snapping would fight the scrolling that dragging to an edge does.
            className={`-mx-4 flex scroll-px-4 gap-3 overflow-x-auto px-4 py-2 [scrollbar-width:thin] min-[900px]:-mx-8 min-[900px]:scroll-px-8 min-[900px]:px-8 ${dragging ? "" : "snap-x snap-mandatory"}`}
          >
            {shown.map((wallet) => (
              <SortableCard key={wallet.id} wallet={wallet} onOpen={() => onOpen(wallet)} />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      {shown.length > 1 ? (
        <p className="text-sm text-muted-foreground">
          <span className="pointer-coarse:hidden">Drag a card to move it.</span>
          <span className="hidden pointer-coarse:inline">Press and hold a card to move it.</span>
        </p>
      ) : null}
      {reorder.isError ? <Alert variant="destructive">{errorMessage(reorder.error)}</Alert> : null}
    </section>
  );
}

function SortableCard({ wallet, onOpen }: { wallet: Wallet; onOpen: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: wallet.id });
  return (
    <li
      ref={setNodeRef}
      className={`w-[min(76vw,290px)] shrink-0 snap-start ${isDragging ? "relative z-10" : ""}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        onClick={onOpen}
        className={`block w-full touch-manipulation rounded-2xl outline-none [-webkit-touch-callout:none] focus-visible:ring-3 focus-visible:ring-ring ${isDragging ? "scale-105 cursor-grabbing opacity-90" : "cursor-pointer"}`}
      >
        <WalletCard wallet={wallet} />
      </button>
    </li>
  );
}

/** What screen readers hear while a card moves. The library's own wording would read out ids. */
function announcementsFor(wallets: Wallet[]): Announcements {
  const nameOf = (id: UniqueIdentifier) => wallets.find((wallet) => wallet.id === id)?.name ?? "Card";
  const placeOf = (id: UniqueIdentifier) => `${wallets.findIndex((wallet) => wallet.id === id) + 1} of ${wallets.length}`;
  return {
    onDragStart: ({ active }) => `Picked up ${nameOf(active.id)}, ${placeOf(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? `${nameOf(active.id)} is now ${placeOf(over.id)}.` : undefined),
    onDragEnd: ({ active, over }) => (over ? `Dropped ${nameOf(active.id)} at ${placeOf(over.id)}.` : `Dropped ${nameOf(active.id)}.`),
    onDragCancel: ({ active }) => `${nameOf(active.id)} went back to its place.`,
  };
}
