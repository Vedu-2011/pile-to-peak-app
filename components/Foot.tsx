import Link from "next/link";

/** The end of every page: a roof, with the two next places to go. */
export function Foot({ links }: { links: [href: string, name: string][] }) {
  return (
    <footer className="foot">
      <nav aria-label="Next">{links.map(([href, name]) => <Link key={href} href={href}>{name}</Link>)}</nav>
    </footer>
  );
}
