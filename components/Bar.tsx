import Link from "next/link";

const LINKS = [["/results/", "Results"], ["/maths/", "Check my maths"]] as const;

export function Bar({ here }: { here?: string }) {
  return (
    <header className="bar">
      <Link href="/" className="name">Pile to Peak</Link>
      <nav aria-label="Pages">{LINKS.map(([href, name]) => <Link key={href} href={href} aria-current={here === href ? "page" : undefined}>{name}</Link>)}</nav>
    </header>
  );
}
