"use client";
import { useEffect, useRef, useState } from "react";

/** On a phone, the way back to the pile. It stays at the top while the roof is on the screen, where the small roof sits the rest of the time. */
export function Back({ onBack, children }: { onBack: () => void; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    // On once the result has reached the top part of the screen.
    const o = new IntersectionObserver((all) => setOn(all.at(-1)!.isIntersecting), { rootMargin: "0px 0px -70% 0px" });
    o.observe(box.current!.parentElement!);
    return () => o.disconnect();
  }, []);
  return <div ref={box} className="now back" data-on={on}><div><p>{children}</p><button className="plain quiet" onClick={onBack}>Back to the pile</button></div></div>;
}
