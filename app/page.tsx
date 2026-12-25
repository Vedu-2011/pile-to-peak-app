import type { Metadata } from "next";
import { App } from "@/components/App";
import { Checked, Proof, Steps, Why } from "@/components/Story";
import { design } from "@/lib/design";
import { EXAMPLE_IN, EXAMPLE_SPAN_IN, addBoards } from "@/lib/words";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** The page opens on the example's own answer, worked out by the engine when the page is built. */
export default function Page() {
  const roof = design({ boards: addBoards([], EXAMPLE_IN), spanIn: EXAMPLE_SPAN_IN });
  if (roof.kind !== "roof") throw new Error("The example pile no longer makes a roof.");
  return <App example={roof}><Steps roof={roof} /><Proof /><Checked roof={roof} /><Why /></App>;
}
