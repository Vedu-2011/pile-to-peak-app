"use client";
import { useEffect, useRef } from "react";

/** Lets its children play their one small entrance the first time they come into view. Without code they are simply there. */
export function Seen({ className, children }: { className: string; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current!;
    if (el.getBoundingClientRect().top < innerHeight || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.dataset.seen = "no";
    const o = new IntersectionObserver(([e]) => { if (e!.isIntersecting) { el.dataset.seen = "yes"; o.disconnect(); } }, { threshold: 0.35 });
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return <div ref={box} className={className}>{children}</div>;
}
