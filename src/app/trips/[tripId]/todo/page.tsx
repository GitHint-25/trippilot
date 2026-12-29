import type { Metadata } from "next";
import { AddButton } from "@/components/trip/item-actions";
import { PageHeader } from "@/components/trip/page-header";
import { TodoBoard } from "@/components/trip/todo-board";
import { nowLocal } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { getTodos } from "@/server/queries";

export const metadata: Metadata = { title: t.nav.todo };

export default async function TodoPage({ params }: PageProps<"/trips/[tripId]/todo">) {
  const todos = await getTodos((await params).tripId);
  return (
    <>
      <PageHeader title={t.nav.todo}><AddButton entity="todo" /></PageHeader>
      <TodoBoard todos={todos} today={nowLocal().slice(0, 10)} />
    </>
  );
}
