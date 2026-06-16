import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlayerProfile } from "@/components/player/player-profile";
import type { Platform } from "@/lib/providers/types";

const VALID: Platform[] = ["PC", "PSN", "XBOX"];

interface Params {
  params: Promise<{ platform: string; username: string }>;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { platform, username } = await params;
  const name = decodeURIComponent(username);
  return {
    title: `${name} — ${platform.toUpperCase()} Stats`,
    description: `Rainbow Six Siege statistics for ${name} on ${platform.toUpperCase()}: rank, K/D, win rate, operators and rank history.`,
    openGraph: {
      title: `${name} · SiegeStats`,
      description: `R6 Siege stats for ${name} (${platform.toUpperCase()}).`,
    },
  };
}

export default async function PlayerPage({ params }: Params) {
  const { platform, username } = await params;
  const upper = platform.toUpperCase() as Platform;
  if (!VALID.includes(upper)) notFound();

  return (
    <div className="container py-8">
      <PlayerProfile username={decodeURIComponent(username)} platform={upper} />
    </div>
  );
}
