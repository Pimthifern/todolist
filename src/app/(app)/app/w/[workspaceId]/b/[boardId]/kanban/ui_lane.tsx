"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SortableCard } from "./ui_card";

export function SortableLane({
  laneId,
  title,
  items,
  activeId,
}: {
  laneId: string;
  title: string;
  items: { id: string; title: string }[];
  activeId: string | null;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: laneId });

  return (
    <div ref={setNodeRef} className={isOver ? "ring-2 ring-ring/50 rounded-lg" : ""}>
      <Card>
        <CardHeader className="py-3">
          <CardTitle className="text-sm">
            {title}{" "}
            <span className="text-xs text-muted-foreground">({items.length})</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
            {items.map((it) => (
              <SortableCard key={it.id} id={it.id} title={it.title} active={activeId === it.id} />
            ))}
          </SortableContext>
        </CardContent>
      </Card>
    </div>
  );
}

