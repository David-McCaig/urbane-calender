import { Check } from 'lucide-react';

export function LightspeedConnected() {
  return (
    <div className="relative flex w-full max-w-md flex-col items-center overflow-hidden py-16 text-center">
      <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300">
        <Check className="h-8 w-8" strokeWidth={2.5} />
      </div>
      <h1 className="text-2xl font-semibold tracking-tight">Lightspeed connected!</h1>
      <p className="mt-2 max-w-sm text-muted-foreground">
        Your account is connected. Next, invite the mechanics who will appear on your service calendar.
      </p>
    </div>
  );
}
