"use server";

import { cookies } from "next/headers";

type Todo = {
  id: string;
  text: string;
  done: boolean;
  createdAt: number;
};

const COOKIE_NAME = "todos";
const MAX_TODOS = 200;
const MAX_TEXT_LENGTH = 200;

function isTodo(value: unknown): value is Todo {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;

  return (
    typeof record.id === "string" &&
    typeof record.text === "string" &&
    typeof record.done === "boolean" &&
    typeof record.createdAt === "number"
  );
}

async function readTodosFromCookie(): Promise<Todo[]> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(COOKIE_NAME)?.value;
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(isTodo).slice(0, MAX_TODOS);
  } catch {
    return [];
  }
}

async function writeTodosToCookie(nextTodos: Todo[]) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, JSON.stringify(nextTodos.slice(0, MAX_TODOS)), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function addTodo(formData: FormData) {
  const text = String(formData.get("text") ?? "")
    .trim()
    .slice(0, MAX_TEXT_LENGTH);
  if (!text) return;

  const todos = await readTodosFromCookie();
  const todo: Todo = {
    id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
    text,
    done: false,
    createdAt: Date.now(),
  };

  await writeTodosToCookie([todo, ...todos]);
}

export async function toggleTodo(id: string) {
  const todos = await readTodosFromCookie();
  const next = todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
  await writeTodosToCookie(next);
}

export async function deleteTodo(id: string) {
  const todos = await readTodosFromCookie();
  await writeTodosToCookie(todos.filter((t) => t.id !== id));
}

export async function clearCompleted() {
  const todos = await readTodosFromCookie();
  await writeTodosToCookie(todos.filter((t) => !t.done));
}

export async function getTodos() {
  return (await readTodosFromCookie()).sort((a, b) => b.createdAt - a.createdAt);
}

