import type { Metadata } from "next";
import { GlobalOperators } from "@/components/operators/global-operators";
import { OperatorsExplorer } from "@/components/operators/operators-explorer";

export const metadata: Metadata = {
  title: "Operator Statistics",
  description: "Global Rainbow Six Siege operator statistics — pick rate, win rate and K/D — plus per-player breakdowns.",
};

export default function OperatorsPage() {
  return (
    <div className="container space-y-12 py-10">
      <section>
        <div className="mb-5">
          <h1 className="text-3xl font-bold">Operator Statistics</h1>
          <p className="mt-2 text-muted-foreground">
            Global operator meta — pick rate, win rate and K/D across tracked players. Sort, filter by side, and page
            through the full roster. No search required.
          </p>
        </div>
        <GlobalOperators />
      </section>

      <section className="border-t border-border pt-10">
        <div className="mb-5">
          <h2 className="text-2xl font-bold">Look up a specific player</h2>
          <p className="mt-2 text-muted-foreground">
            Want one player's operator breakdown? Search them here.
          </p>
        </div>
        <OperatorsExplorer />
      </section>
    </div>
  );
}
