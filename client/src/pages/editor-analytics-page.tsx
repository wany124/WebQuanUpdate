import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, Globe2, MapPin, RefreshCw } from "lucide-react";
import { EditorLayout } from "./editor-page";
import {
  VisitorMap,
  placeLabelFromLocation,
  type VisitorMapResponse,
} from "@/components/visitor-map";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { queryClient } from "@/lib/queryClient";

function formatLastSeen(value?: string | Date | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString();
}

export default function EditorAnalyticsPage() {
  const { data, isLoading, isFetching } = useQuery<VisitorMapResponse>({
    queryKey: ["/api/visitor-map"],
    staleTime: 30_000,
  });

  const topCountries = useMemo(() => {
    if (!data) return [];
    const counts = new Map<string, number>();
    for (const loc of data.locations) {
      const key = loc.country || "Unknown";
      counts.set(key, (counts.get(key) || 0) + loc.hitCount);
    }
    return Array.from(counts.entries())
      .map(([country, hits]) => ({ country, hits }))
      .sort((a, b) => b.hits - a.hits)
      .slice(0, 8);
  }, [data]);

  const topLocations = useMemo(() => {
    if (!data) return [];
    return [...data.locations]
      .sort((a, b) => b.hitCount - a.hitCount)
      .slice(0, 15);
  }, [data]);

  return (
    <EditorLayout>
      <div className="p-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Visitor Analytics</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Private dashboard — not shown on the public site
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() =>
              void queryClient.invalidateQueries({ queryKey: ["/api/visitor-map"] })
            }
            disabled={isFetching}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Total visits
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">
                {isLoading ? "—" : (data?.totalHits ?? 0).toLocaleString()}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Unique locations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">
                {isLoading ? "—" : (data?.uniqueVisitors ?? 0).toLocaleString()}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Globe2 className="h-4 w-4" />
                Countries
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">
                {isLoading ? "—" : topCountries.length.toLocaleString()}
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Visitor map</CardTitle>
          </CardHeader>
          <CardContent>
            <VisitorMap heightClassName="h-[420px]" />
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Top countries</CardTitle>
            </CardHeader>
            <CardContent>
              {topCountries.length === 0 ? (
                <p className="text-sm text-muted-foreground">No visitor data yet.</p>
              ) : (
                <ul className="space-y-2">
                  {topCountries.map((row) => (
                    <li
                      key={row.country}
                      className="flex items-center justify-between text-sm border-b border-border/50 pb-2 last:border-0"
                    >
                      <span>{row.country}</span>
                      <span className="font-medium tabular-nums">{row.hits}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Top locations</CardTitle>
            </CardHeader>
            <CardContent>
              {topLocations.length === 0 ? (
                <p className="text-sm text-muted-foreground">No visitor data yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-muted-foreground border-b">
                        <th className="py-2 pr-3 font-medium">Location</th>
                        <th className="py-2 pr-3 font-medium">Visits</th>
                        <th className="py-2 font-medium">Last seen</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topLocations.map((loc) => (
                        <tr key={loc.id} className="border-b border-border/40 last:border-0">
                          <td className="py-2 pr-3">{placeLabelFromLocation(loc)}</td>
                          <td className="py-2 pr-3 tabular-nums">{loc.hitCount}</td>
                          <td className="py-2 text-muted-foreground">
                            {formatLastSeen(loc.lastSeenAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </EditorLayout>
  );
}
