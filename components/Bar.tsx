import Link from "next/link";

const LINKS = [["/results/", "Results"], ["/maths/", "Check my maths"]] as const;

/** On the home page the name goes back to the top: following the link would keep the pile but drop it from the address. */
export function Bar({ here, onName }: { here?: string; onName?: (e: React.MouseEvent) => void }) {
  return (
    <header className="bar">
      <Link href="/" className="name" onClick={onName}>Pile to Peak</Link>
      <nav aria-label="Pages">{LINKS.map(([href, name]) => <Link key={href} href={href} aria-current={here === href ? "page" : undefined}>{name}</Link>)}</nav>
    </header>
  );
}
