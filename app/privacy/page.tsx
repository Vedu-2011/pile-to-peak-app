import type { Metadata } from "next";
import { Bar } from "@/components/Bar";
import { Foot } from "@/components/Foot";

export const metadata: Metadata = { title: "Privacy: Pile to Peak", alternates: { canonical: "/privacy/" } };

export default function Privacy() {
  return (
    <>
    <div className="page">
      <Bar />
      <main className="prose">
        <h1>Privacy</h1>
        <p><b>Your browser works out the roof, on your own device. There is no account, and the app never asks for your name, email or location.</b></p>
        <p>The one thing to know: the boards you add go into the builder page’s web address, and a web address can travel.</p>

        <h2>The boards you type in</h2>
        <p>What you type in the lengths box stays on the page until you tap Add. Once you add or take out a board, or change the width or the “Old wood only” tick, the address holds each board’s letter and length, the truss width and that tick. It looks like this:</p>
        <p><b>/?span=16&amp;b=A96_B80</b></p>
        <p>That is how your pile comes back when you reload, and how you can send it to someone. It also means:</p>
        <ul>
          <li>Anyone who gets the link sees that pile.</li>
          <li>The company that hosts this site can see the address when you reload it, open it as a link or go to another page here, and while the page loads its own files.</li>
          <li>The address can stay in your browser history until you clear it.</li>
        </ul>
        <p>I have no database, so I keep no copy of your pile. Tap “Example pile” to take your boards out of the address. The back button can still bring an older address up.</p>

        <h2>What the host sees</h2>
        <p>Vercel hosts this site. Like any host, it gets your IP address, your browser’s name, the page you came from, the time, and the address of each page and file you open. It may show me some recent visits. The app itself saves none of that. How long Vercel keeps it is up to Vercel: see <a href="https://vercel.com/legal/privacy-notice">its privacy notice</a>.</p>

        <h2>Cookies and tracking</h2>
        <p>The app sets no cookies and saves no data in your browser’s storage. Your browser may keep copies of the page’s files, as it does for any site. There are no ads and no visitor tracking, and nothing goes to an AI model. The fonts come from this site.</p>

        <h2>Printing and links</h2>
        <p>The cut list goes to your own browser’s print window. If you tap a link to another site, that site can see you came from Pile to Peak, but not your boards. After that, its own rules apply.</p>

        <h2>Kids and teens</h2>
        <p>Nobody has to say who they are or how old they are to use this app, and there is nowhere to sign up.</p>

        <h2>Getting something removed</h2>
        <p>I hold nothing of yours to delete. To clear your side, clear this site from your browser history. A link you have already sent keeps working, because the pile is written in the link itself.</p>

        <h2>Questions</h2>
        <p>Ask on <a href="https://github.com/Vedu-2011/pile-to-peak-app/issues">the project’s GitHub page</a>. Posts there are public, so please leave out anything private.</p>
        <p>Last updated December 24, 2026. If the app changes what it does with your boards, I will change this page too.</p>
      </main>
    </div>
    <Foot links={[["/", "Try your own boards"], ["/results/", "How 1,000 piles did"]]} />
    </>
  );
}
