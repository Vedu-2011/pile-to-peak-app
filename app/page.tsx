import { App } from "@/components/App";
import { design } from "@/lib/design";
import { EXAMPLE_IN, EXAMPLE_SPAN_IN, addBoards, piecesOf } from "@/lib/words";

/** The first screen shows the example's own answer, worked out by the engine when the page is built. */
export default function Page() {
  const roof = design({ boards: addBoards([], EXAMPLE_IN), spanIn: EXAMPLE_SPAN_IN });
  if (roof.kind !== "roof") throw new Error("The example pile no longer makes a roof.");
  return <App example={{ shape: roof.shape, pieces: piecesOf(roof) }} />;
}
