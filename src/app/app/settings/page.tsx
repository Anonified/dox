import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getPublicAiSettings } from "@/lib/settings";
import { SettingsClient } from "@/components/settings/settings-client";

export const metadata: Metadata = {
  title: "Settings",
};

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const initialSettings = await getPublicAiSettings(user.id);
  return <SettingsClient user={user} initialSettings={initialSettings} />;
}
