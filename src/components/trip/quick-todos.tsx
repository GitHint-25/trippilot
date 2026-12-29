"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatShort } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { saveItem } from "@/server/actions";
import { DoneToggle } from "./quick-controls";
import { useTrip } from "./trip-context";

type Todo = { id: string; title: string; dueDate: string | null; status: string; assigneeId: string | null };

/** Panneau de droite : les prochaines tâches, à cocher ou à ajouter sans changer de page. */
export function QuickTodos({ todos, today }: { todos: Todo[]; today: string }) {
  const trip = useTrip()!;
  const pathname = usePathname();
  const form = useRef<HTMLFormElement>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  // La page Tâches montre déjà tout, et la carte a besoin de la largeur.
  if (/\/(todo|map)$/.test(pathname)) return null;

  const names = new Map(trip.participants.map((p) => [p.id, p.name]));
  return (
    <aside aria-label={t.todo.quick} className="sticky top-0 hidden h-dvh w-72 shrink-0 overflow-y-auto border-l p-5 xl:block print:hidden">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="font-semibold">{t.todo.quick}</h2>
        <Link href={`/trips/${trip.id}/todo`} className="text-sm text-primary hover:underline">{t.overview.seeAll}</Link>
      </div>
      <form
        ref={form}
        className="mb-3 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          data.set("stage", "BEFORE");
          data.set("status", "TODO");
          startTransition(async () => {
            const result = await saveItem("todo", trip.id, null, data).catch(() => null);
            if (result?.ok) form.current?.reset();
            setError(result?.ok ? "" : (result?.errors?.title ?? t.common.unexpected));
          });
        }}
      >
        <Input name="title" aria-label={t.todo.quickAdd} placeholder={t.todo.quickAdd} required autoComplete="off" />
        <Button type="submit" size="icon" disabled={pending} aria-label={t.entities.todo.add}><Plus aria-hidden /></Button>
      </form>
      {error && <p role="alert" className="mb-2 text-xs text-destructive">{error}</p>}
      {todos.length === 0 && <p className="text-sm text-muted-foreground">{t.todo.quickEmpty}</p>}
      <ul className="grid gap-1">
        {todos.slice(0, 10).map((todo) => (
          <li key={todo.id} className="-ml-1.5 flex items-start gap-1">
            <DoneToggle entity="todo" id={todo.id} done={false} name={todo.title} />
            <div className="min-w-0 py-1.5">
              <p className="text-sm leading-snug">{todo.title}</p>
              <p className="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                {todo.dueDate && (
                  <span className={cn(todo.dueDate < today && "font-medium text-destructive")}>
                    {todo.dueDate < today && `${t.todo.overdue}, `}{formatShort(todo.dueDate)}
                  </span>
                )}
                {todo.assigneeId && <span>{names.get(todo.assigneeId)}</span>}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </aside>
  );
}
