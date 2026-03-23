"use client";

import { useEffect } from "react";
import { io } from "socket.io-client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

type Props = {
  workspaceId?: string;
  boardId?: string;
};

export function RealtimeBridge({ workspaceId, boardId }: Props) {
  const router = useRouter();

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_REALTIME_WS_URL;
    if (!url) return;

    const socket = io(url, { transports: ["websocket"] });

    socket.on("connect", () => {
      socket.emit("join", { workspaceId, boardId });
    });

    const refresh = (msg?: string) => {
      if (msg) toast.message(msg);
      router.refresh();
    };

    socket.on("item.created", () => refresh("Item created"));
    socket.on("item.updated", () => refresh());
    socket.on("item.deleted", () => refresh());
    socket.on("comment.created", () => refresh("New comment"));
    socket.on("board.updated", () => refresh());

    const presenceTimer = boardId
      ? window.setInterval(() => {
          socket.emit("presence", { boardId, at: Date.now() });
        }, 10000)
      : null;

    return () => {
      if (presenceTimer) window.clearInterval(presenceTimer);
      socket.disconnect();
    };
  }, [router, workspaceId, boardId]);

  return null;
}

