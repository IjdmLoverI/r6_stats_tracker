"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PLATFORMS } from "@/lib/constants";

export function PlayerSearchForm({
  size = "default",
  initialUsername = "",
  initialPlatform = "PC",
}: {
  size?: "default" | "lg";
  initialUsername?: string;
  initialPlatform?: string;
}) {
  const router = useRouter();
  const [username, setUsername] = useState(initialUsername);
  const [platform, setPlatform] = useState(initialPlatform);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const u = username.trim();
    if (u.length < 2) return;
    router.push(`/player/${platform}/${encodeURIComponent(u)}`);
  }

  return (
    <form onSubmit={submit} className="flex w-full flex-col gap-2 sm:flex-row">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Ubisoft username…"
          className={size === "lg" ? "h-12 pl-9 text-base" : "pl-9"}
          aria-label="Username"
          autoComplete="off"
        />
      </div>
      <Select
        value={platform}
        onChange={(e) => setPlatform(e.target.value)}
        options={PLATFORMS.map((p) => ({ value: p.value, label: p.label }))}
        className={size === "lg" ? "h-12 sm:w-44" : "sm:w-40"}
        aria-label="Platform"
      />
      <Button type="submit" size={size === "lg" ? "lg" : "default"} className="sm:w-auto">
        <Search className="h-4 w-4" /> Search
      </Button>
    </form>
  );
}
