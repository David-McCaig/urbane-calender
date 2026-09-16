import { redirect } from "next/navigation";
import { CircleAlert } from "lucide-react";

import { resolveActiveShop } from "@/lib/actions/membership";
import Calendar from "@/components/calender/Calendar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { priorityLists } from "@/flags";

export default async function ProtectedPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  let shopId: string | null;
  try {
    shopId = await resolveActiveShop();
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'Not authenticated') {
      redirect("/auth/login");
    }
    throw err; // let network/Supabase errors reach the error.tsx boundary
  }

  if (!shopId) {
    redirect("/onboarding");
  }

  const priorityListsEnabled = await priorityLists();

  return (
    <div className="w-full space-y-4">
      {error && (
        <Alert variant="destructive" className="mx-auto mt-4 max-w-4xl">
          <CircleAlert />
          <AlertTitle>Lightspeed didn&apos;t connect</AlertTitle>
          <AlertDescription>
            Please try again. If the problem continues, contact support.
          </AlertDescription>
        </Alert>
      )}
      <Calendar priorityListsEnabled={priorityListsEnabled} />
    </div>
  );
}
