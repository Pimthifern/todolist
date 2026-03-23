import { revalidatePath } from "next/cache";

import { addTodo, clearCompleted, deleteTodo, getTodos, toggleTodo } from "@/app/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Check, Circle } from "lucide-react";

function countCompleted(todos: { done: boolean }[]) {
  return todos.reduce((acc, t) => acc + (t.done ? 1 : 0), 0);
}

export default async function DemoPage() {
  const todos = await getTodos();
  const completed = countCompleted(todos);
  const remaining = todos.length - completed;

  async function addAction(formData: FormData) {
    "use server";
    await addTodo(formData);
    revalidatePath("/demo");
  }

  async function toggleAction(id: string) {
    "use server";
    await toggleTodo(id);
    revalidatePath("/demo");
  }

  async function deleteAction(id: string) {
    "use server";
    await deleteTodo(id);
    revalidatePath("/demo");
  }

  async function clearCompletedAction() {
    "use server";
    await clearCompleted();
    revalidatePath("/demo");
  }

  return (
    <div className="min-h-screen bg-background">
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10 sm:px-6">
        <header className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">Cookie demo</h1>
            <p className="text-sm text-muted-foreground">Server Actions + cookies</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{remaining} remaining</Badge>
            <Badge variant={completed ? "default" : "secondary"}>
              {completed} completed
            </Badge>
          </div>
        </header>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add a task</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={addAction} className="flex gap-2">
              <Input
                name="text"
                placeholder="What do you need to do?"
                autoComplete="off"
                maxLength={200}
                required
              />
              <Button type="submit">Add</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle className="text-base">Tasks</CardTitle>
            <form action={clearCompletedAction}>
              <Button type="submit" variant="outline" disabled={!completed}>
                Clear completed
              </Button>
            </form>
          </CardHeader>
          <CardContent className="space-y-3">
            {todos.length === 0 ? (
              <p className="text-sm text-muted-foreground">No tasks yet. Add one above.</p>
            ) : (
              <ul className="space-y-2">
                {todos.map((t) => (
                  <li key={t.id}>
                    <div className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2">
                      <form action={toggleAction.bind(null, t.id)}>
                        <Button
                          type="submit"
                          variant="outline"
                          size="icon"
                          aria-label={t.done ? "Mark as not done" : "Mark as done"}
                          aria-pressed={t.done}
                        >
                          {t.done ? <Check /> : <Circle />}
                        </Button>
                      </form>
                      <div className="min-w-0 flex-1">
                        <p
                          className={[
                            "truncate text-sm",
                            t.done ? "text-muted-foreground line-through" : "",
                          ].join(" ")}
                          title={t.text}
                        >
                          {t.text}
                        </p>
                      </div>
                      <form action={deleteAction.bind(null, t.id)}>
                        <Button type="submit" variant="ghost">
                          Delete
                        </Button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <Separator />
            <p className="text-xs text-muted-foreground">
              Demo page. The real app lives at <code>/app</code>.
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

