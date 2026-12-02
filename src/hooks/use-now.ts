import { useEffect, useState } from "react";

// Ticks every 30s so "Busy until 2:00 PM" badges roll over without a reload.
export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}
