import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Create your account",
  description: "Create a free Dox workspace and start writing.",
};

export default async function SignUpPage() {
  const user = await getCurrentUser();
  if (user) redirect("/app");

  return (
    <AuthShell>
      <AuthForm mode="signup" />
    </AuthShell>
  );
}
