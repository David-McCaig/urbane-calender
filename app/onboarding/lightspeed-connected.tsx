'use client';

import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import Confetti from 'react-confetti';

export function LightspeedConnected() {
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [reduceMotion, setReduceMotion] = useState(true);

  useEffect(() => {
    const updateViewport = () => setViewport({
      width: window.innerWidth,
      height: window.innerHeight,
    });

    updateViewport();
    setReduceMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  return (
    <div className="relative flex w-full max-w-md flex-col items-center overflow-hidden py-16 text-center">
      {!reduceMotion && viewport.width > 0 && (
        <Confetti
          width={viewport.width}
          height={viewport.height}
          numberOfPieces={180}
          recycle={false}
          style={{ position: 'fixed' }}
        />
      )}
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
