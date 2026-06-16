"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, CheckCircle2, Database, Gauge, RefreshCw, ServerCrash, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/stat-card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn, timeAgo } from "@/lib/utils";

interface ProviderHealth {
  key: string;
  healthy: boolean;
  latencyMs: number;
  checkedAt: string;
  error?: string;
}
interface StatusData {
  activeProvider: string;
  providerChain: { key: string; name: string }[];
  providers: ProviderHealth[];
  cache: { backend: string; keys: number };
  database: { enabled: boolean };
  errorRate: { total: number; errors: number; rate: number } | null;
  timestamp: string;
}

async function fetchStatus(): Promise<StatusData> {
  const res = await fetch("/api/admin/status", { credentials: "include" });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || "Failed to load");
  return json.data as StatusData;
}

function LoginGate({ onSuccess }: { onSuccess: () => void }) {
  const [token, setToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    setLoading(false);
    if (res.ok) onSuccess();
    else setError("Invalid admin token");
  }

  return (
    <Card className="mx-auto max-w-md">
      <CardHeader>
        <CardTitle>Admin Access</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-3">
          <Input
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Admin token (ADMIN_TOKEN)"
          />
          {error && <p className="text-sm text-danger">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function AdminDashboard() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const { data, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["admin-status"],
    queryFn: fetchStatus,
    retry: false,
    refetchInterval: 15_000,
    enabled: authed !== false,
  });

  useEffect(() => {
    if (isError) setAuthed((error as Error)?.message === "UNAUTHORIZED" ? false : true);
    else if (data) setAuthed(true);
  }, [isError, error, data]);

  if (authed === false) return <LoginGate onSuccess={() => { setAuthed(true); refetch(); }} />;
  if (!data) return <p className="text-sm text-muted-foreground">Loading operational data…</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Updated {timeAgo(data.timestamp)} · auto-refresh 15s
        </p>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} /> Refresh
        </Button>
      </div>

      <div className="stat-grid">
        <StatCard label="Active Provider" value={data.activeProvider} icon={Activity} accent />
        <StatCard label="Cache Backend" value={data.cache.backend} icon={Gauge} hint={`${data.cache.keys} keys`} />
        <StatCard label="Database" value={data.database.enabled ? "Enabled" : "Disabled"} icon={Database} />
        <StatCard
          label="Error Rate (1h)"
          value={data.errorRate ? `${data.errorRate.rate}%` : "—"}
          icon={ServerCrash}
          hint={data.errorRate ? `${data.errorRate.errors}/${data.errorRate.total} req` : "no log data"}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Provider Health</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Provider</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Latency</TableHead>
                <TableHead>Checked</TableHead>
                <TableHead>Detail</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.providers.map((p) => (
                <TableRow key={p.key}>
                  <TableCell className="font-medium">
                    {p.key}
                    {p.key === data.activeProvider && <Badge className="ml-2">active</Badge>}
                  </TableCell>
                  <TableCell>
                    {p.healthy ? (
                      <span className="inline-flex items-center gap-1 text-success">
                        <CheckCircle2 className="h-4 w-4" /> Healthy
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-danger">
                        <XCircle className="h-4 w-4" /> Down
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{p.latencyMs} ms</TableCell>
                  <TableCell className="text-muted-foreground">{timeAgo(p.checkedAt)}</TableCell>
                  <TableCell className="max-w-[16rem] truncate text-xs text-muted-foreground">{p.error ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Provider Fallover Chain</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2">
          {data.providerChain.map((p, i) => (
            <span key={p.key} className="flex items-center gap-2">
              <Badge variant={i === 0 ? "default" : "secondary"}>{p.name}</Badge>
              {i < data.providerChain.length - 1 && <span className="text-muted-foreground">→</span>}
            </span>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
