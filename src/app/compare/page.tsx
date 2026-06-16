import type { Metadata } from "next";
import { CompareExplorer } from "@/components/compare/compare-explorer";

export const metadata: Metadata = {
  title: "Compare Players",
  description: "Compare two Rainbow Six Siege players side-by-side with radar and bar charts.",
};

export default function ComparePage() {
  return (
    <div className="container py-10">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Compare Players</h1>
        <p className="mt-2 text-muted-foreground">Stack two players head-to-head across every key metric.</p>
      </div>
      <CompareExplorer />
    </div>
  );
}
