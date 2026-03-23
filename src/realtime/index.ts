import http from "node:http";
import { Server } from "socket.io";

const port = Number(process.env.PORT ?? 4000);
const sharedSecret = process.env.REALTIME_SHARED_SECRET ?? "";

const server = http.createServer((_req, res) => {
  res.statusCode = 200;
  res.end("realtime ok");
});

const io = new Server(server, {
  cors: { origin: true, credentials: true },
});

type EmitRequestBody = {
  room: string;
  event: string;
  payload?: unknown;
};

function isEmitRequestBody(value: unknown): value is EmitRequestBody {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.room === "string" && typeof record.event === "string";
}

io.on("connection", (socket) => {
  socket.on("join", ({ workspaceId, boardId }) => {
    if (typeof workspaceId === "string") socket.join(`w:${workspaceId}`);
    if (typeof boardId === "string") socket.join(`b:${boardId}`);
  });

  socket.on("presence", (payload) => {
    io.to(`b:${payload?.boardId}`).emit("presence", payload);
  });
});

// Simple HTTP endpoint to emit events from worker/web
server.on("request", async (req, res) => {
  if (req.method !== "POST" || req.url !== "/emit") return;
  const auth = req.headers.authorization ?? "";
  if (!auth.startsWith("Bearer ") || auth.slice(7) !== sharedSecret) {
    res.statusCode = 401;
    res.end("unauthorized");
    return;
  }

  let body = "";
  req.on("data", (chunk) => (body += chunk));
  req.on("end", () => {
    try {
      const parsed = JSON.parse(body) as unknown;
      if (!isEmitRequestBody(parsed)) {
        res.statusCode = 400;
        res.end("bad request");
        return;
      }

      io.to(parsed.room).emit(parsed.event, parsed.payload ?? {});
      res.statusCode = 200;
      res.end("ok");
    } catch {
      res.statusCode = 400;
      res.end("bad json");
    }
  });
});

server.listen(port, () => {
  console.log(`[realtime] listening on :${port}`);
});

