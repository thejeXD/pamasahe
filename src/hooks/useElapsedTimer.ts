import { useEffect, useState } from "react";

export function useElapsedTimer(startedAt: number | null): number {
  const [elapsedMs, setElapsedMs] = useState(() =>
    startedAt ? Math.max(0, Date.now() - startedAt) : 0
  );

  useEffect(() => {
    if (!startedAt) {
      setElapsedMs(0);
      return;
    }

    const tick = () => setElapsedMs(Math.max(0, Date.now() - startedAt));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [startedAt]);

  return elapsedMs;
}
