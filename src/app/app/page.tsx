import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { listDocuments, type DocView } from "@/lib/docs";
import { DashboardClient } from "@/components/dashboard/dashboard-client";

export const metadata: Metadata = {
  title: "Your documents",
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const params = await searchParams;
  const view: DocView =
    params.view === "starred" || params.view === "trash" ? params.view : "all";

  const [docs, all, starred, trash] = await Promise.all([
    listDocuments(user.id, view),
    listDocuments(user.id, "all"),
    listDocuments(user.id, "starred"),
    listDocuments(user.id, "trash"),
  ]);

  const stats = {
    documents: all.length,
    words: all.reduce((total, doc) => total + doc.wordCount, 0),
    aiEdits: all.reduce((total, doc) => total + doc.aiEdits, 0),
    starred: starred.length,
    trash: trash.length,
  };

  return (
    <DashboardClient user={user} docs={docs} view={view} stats={stats} />
  );
}
