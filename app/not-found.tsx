import Link from "next/link";
import { Bar } from "@/components/Bar";

export default function NotFound() {
  return (
    <div className="page">
      <Bar />
      <main className="lost">
        <h1>No board here.</h1>
        <span className="board" aria-hidden="true"><span className="len">not in the pile</span></span>
        <p className="what">This page doesn’t exist. The pile does.</p>
        <Link className="go" href="/">Go to the pile</Link>
        <p className="privacy"><Link href="/privacy/">Privacy</Link></p>
      </main>
    </div>
  );
}
