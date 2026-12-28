import { Link, useSearchParams } from "react-router";
import { PageFrame, useSeen } from "./PageFrame.tsx";
import { whoIn } from "./useViewer.ts";

export function NotFound() {
  const { frame } = useSeen(true), [params] = useSearchParams(), who = whoIn(params);
  return (
    <PageFrame {...frame} title="Page not found">
      <main className="p-8">
        <h2 className="font-title text-4xl font-extrabold">This page does not exist</h2>
        <p className="mt-3">The address may have a typing mistake. Use the links above, or look for the card by its name with Search.</p>
        <Link to={`/list${who}`} className="mt-3 inline-block py-3 underline">See the list of everything</Link>
      </main>
    </PageFrame>
  );
}
