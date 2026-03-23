"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

export function SortableCard({
  id,
  title,
  active,
}: {
  id: string;
  title: string;
  active: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={[
        "rounded-lg border bg-card px-3 py-2 text-sm",
        isDragging ? "opacity-70" : "",
        active ? "ring-2 ring-ring/40" : "",
      ].join(" ")}
      {...attributes}
      {...listeners}
    >
      <div className="line-clamp-2">{title}</div>
    </div>
  );
}

