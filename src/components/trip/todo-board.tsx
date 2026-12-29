"use client";

import { useId, useState } from "react";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { TodoItem } from "@/generated/prisma/browser";
import { formatShort } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AddButton, ItemActions } from "./item-actions";
import { DoneToggle, StatusSelect } from "./quick-controls";
import { useTrip } from "./trip-context";

const NOBODY = "nobody";

export function TodoBoard({ todos, today }: { todos: TodoItem[]; today: string }) {
  const trip = useTrip()!;
  const filterId = useId();
  const [person, setPerson] = useState("");
  const names = new Map(trip.participants.map((p) => [p.id, p.name]));
  const visible = todos.filter((x) => !person || (person === NOBODY ? !x.assigneeId : x.assigneeId === person));

  return (
    <>
      <div className="mb-6 flex items-center gap-2">
        <label htmlFor={filterId} className="text-sm">{t.todo.filter}</label>
        <NativeSelect id={filterId} value={person} onChange={(e) => setPerson(e.target.value)}>
          <NativeSelectOption value="">{t.common.all}</NativeSelectOption>
          {trip.participants.map((p) => <NativeSelectOption key={p.id} value={p.id}>{p.name}</NativeSelectOption>)}
          <NativeSelectOption value={NOBODY}>{t.common.unassigned}</NativeSelectOption>
        </NativeSelect>
      </div>
      <div className="grid items-start gap-6 md:grid-cols-3">
        {Object.entries(t.enums.TodoStage).map(([stage, label]) => {
          // Les tâches terminées descendent en bas de leur colonne.
          const items = visible
            .filter((x) => x.stage === stage)
            .sort((a, b) => Number(a.status === "DONE") - Number(b.status === "DONE"));
          const left = items.filter((x) => x.status !== "DONE").length;
          return (
            <section key={stage} aria-labelledby={`stage-${stage}`}>
              <header className="mb-2 flex items-center justify-between border-b pb-2">
                <h2 id={`stage-${stage}`} className="font-semibold">
                  {label} <span className="ml-1 font-sans text-sm font-normal text-muted-foreground">{t.todo.left(left)}</span>
                </h2>
                <AddButton entity="todo" iconOnly variant="ghost" size="icon" defaults={{ stage }} label={`${t.entities.todo.add} : ${label}`} />
              </header>
              {items.length === 0 && <p className="py-3 text-sm text-muted-foreground">{t.todo.empty}</p>}
              <ul className="divide-y">
                {items.map((todo) => {
                  const done = todo.status === "DONE";
                  const late = !done && todo.dueDate !== null && todo.dueDate < today;
                  return (
                    <li key={todo.id} className="flex items-start gap-1 py-2">
                      <DoneToggle entity="todo" id={todo.id} done={done} name={todo.title} />
                      <div className="min-w-0 flex-1 pt-1">
                        <p className={cn("text-sm font-medium", done && "text-muted-foreground line-through")}>{todo.title}</p>
                        {todo.description && <p className="mt-0.5 text-sm whitespace-pre-line text-muted-foreground">{todo.description}</p>}
                        <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                          {todo.dueDate && (
                            <span className={cn(late && "font-medium text-destructive")}>
                              {late && `${t.todo.overdue}, `}{formatShort(todo.dueDate)}
                            </span>
                          )}
                          <span>{todo.assigneeId ? names.get(todo.assigneeId) : t.common.unassigned}</span>
                        </p>
                        <div className="mt-1.5 flex items-center justify-between">
                          <StatusSelect entity="todo" id={todo.id} value={todo.status} options={t.enums.TodoStatus} name={todo.title} />
                          <ItemActions entity="todo" item={todo} name={todo.title} />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
