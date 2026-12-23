import Link from "next/link";
export default function NotFound() {
  return <main className="page prose"><h1>No page here</h1><p><Link href="/">Go to the pile</Link></p></main>;
}
