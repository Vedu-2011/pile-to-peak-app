import Link from "next/link";

/** The end of every page: a roof, with the next places to go under it. On the home page it ends on the workbench. */
export function Foot({ links, build }: { links: [href: string, name: string][]; build?: boolean }) {
  return (
    <footer className="foot">
      {build && <a className="go" href="#bench">Build a roof</a>}
      <nav aria-label="Next">{links.map(([href, name]) => <Link key={href} href={href}>{name}</Link>)}</nav>
      <p className="privacy"><Link href="/privacy/">Privacy</Link></p>
    </footer>
  );
}
