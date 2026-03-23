"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { moveKanbanItemAction } from "./server-actions";

type KanbanCard = {
  id: string;
  title: string;
};

type KanbanBoardProps = {
  workspaceId: string;
  boardId: string;
  statusColumnId: string;
  lanes: string[];
  itemsByLane: Record<string, KanbanCard[]>;
};

function getLaneTitleClass(lane: string) {
  const key = lane.trim().toLowerCase();

  if (key === "doing" || key === "in progress") return "text-amber-600";
  if (key === "done") return "text-emerald-600";
  if (key === "blocked") return "text-red-600";

  return "text-gray-800";
}

export function KanbanBoard({
  workspaceId,
  boardId,
  statusColumnId,
  lanes,
  itemsByLane,
}: KanbanBoardProps) {
  const router = useRouter();

  const [board, setBoard] = React.useState(itemsByLane);
  const [draggingItemId, setDraggingItemId] = React.useState<string | null>(null);
  const [draggingFromLane, setDraggingFromLane] = React.useState<string | null>(null);
  const [hoverLane, setHoverLane] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  React.useEffect(() => {
    setBoard(itemsByLane);
  }, [itemsByLane]);

  async function handleDrop(targetLane: string) {
    if (!draggingItemId || !draggingFromLane) return;

    if (draggingFromLane === targetLane) {
      setDraggingItemId(null);
      setDraggingFromLane(null);
      setHoverLane(null);
      return;
    }

    const sourceItems = board[draggingFromLane] ?? [];
    const movedItem = sourceItems.find((item) => item.id === draggingItemId);
    if (!movedItem) return;

    const prevBoard = board;

    const nextBoard = {
      ...board,
      [draggingFromLane]: sourceItems.filter((item) => item.id !== draggingItemId),
      [targetLane]: [...(board[targetLane] ?? []), movedItem],
    };

    setBoard(nextBoard);
    setDraggingItemId(null);
    setDraggingFromLane(null);
    setHoverLane(null);
    setIsSaving(true);

    try {
      await moveKanbanItemAction(workspaceId, boardId, movedItem.id, statusColumnId, targetLane);
      router.refresh();
    } catch (err) {
      console.error(err);
      setBoard(prevBoard);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-3xl font-semibold tracking-tight text-gray-900">Kanban</h2>
          <p className="text-sm text-gray-500">Track work by stage and move tasks clearly.</p>
        </div>

        <div className="pt-1 text-sm text-gray-400">{isSaving ? "Saving..." : "Ready"}</div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {lanes.map((lane) => {
          const cards = board[lane] ?? [];
          const isHovered = hoverLane === lane;

          return (
            <section
              key={lane}
              onDragOver={(e) => {
                e.preventDefault();
                setHoverLane(lane);
              }}
              onDrop={(e) => {
                e.preventDefault();
                handleDrop(lane);
              }}
              className={[
                "min-h-[420px] rounded-2xl border border-gray-200 bg-gray-50 p-3 transition-all duration-200",
                isHovered ? "border-gray-300 ring-2 ring-black/5" : "",
              ].join(" ")}
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <h3 className={`text-sm font-semibold ${getLaneTitleClass(lane)}`}>{lane}</h3>
                <span className="text-xs font-medium text-gray-400">({cards.length})</span>
              </div>

              <div className="space-y-2.5">
                {cards.map((card) => {
                  const isDragging = draggingItemId === card.id;

                  return (
                    <article
                      key={card.id}
                      draggable
                      onDragStart={() => {
                        setDraggingItemId(card.id);
                        setDraggingFromLane(lane);
                      }}
                      onDragEnd={() => {
                        setDraggingItemId(null);
                        setDraggingFromLane(null);
                        setHoverLane(null);
                      }}
                      className={[
                        "cursor-grab rounded-xl border border-gray-200 bg-white px-4 py-3",
                        "text-sm font-medium text-gray-800 shadow-sm transition-all duration-200",
                        "active:cursor-grabbing hover:-translate-y-0.5 hover:shadow-md",
                        isDragging ? "rotate-[1deg] opacity-80 shadow-lg ring-2 ring-black/5" : "",
                      ].join(" ")}
                    >
                      {card.title}
                    </article>
                  );
                })}

                {cards.length === 0 ? (
                  <div className="flex min-h-[120px] items-center justify-center rounded-xl border border-dashed border-gray-200 bg-white/60 px-4 py-6 text-center text-sm text-gray-400">
                    Drag tasks here
                  </div>
                ) : null}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}