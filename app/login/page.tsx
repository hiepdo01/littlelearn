import { redirect } from "next/navigation";
import { LoginClient } from "@/components/auth/LoginClient";
import { isDemoModeEnabled } from "@/lib/security";
import { getCurrentActor, getHomePathForRole } from "@/lib/services/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const actor = await getCurrentActor();
  if (actor) {
    redirect(getHomePathForRole(actor.role));
  }

  return (
    <main className="mx-auto flex min-h-screen w-full items-center justify-center px-4 py-8">
      <LoginClient demoMode={isDemoModeEnabled()} />
    </main>
  );
}
