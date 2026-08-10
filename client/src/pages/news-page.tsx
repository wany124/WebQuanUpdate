import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Navbar } from "@/components/navbar";
import { PageHeader } from "@/components/page-header";
import { Footer } from "@/components/footer";
import { ExternalLink, FileText, Loader2 } from "lucide-react";
import type { NewsItem } from "@shared/schema";

function formatNewsDate(date: string | Date) {
  const d = new Date(date);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${year}.${month}.${day}`;
}

export default function NewsPage() {
  const { data: items = [], isLoading } = useQuery<NewsItem[]>({
    queryKey: ["/api/news"],
  });

  const years = useMemo(() => {
    const set = new Set<number>();
    for (const item of items) {
      set.add(new Date(item.date).getUTCFullYear());
    }
    return Array.from(set).sort((a, b) => b - a);
  }, [items]);

  const [activeYear, setActiveYear] = useState<number | "all">("all");

  const filtered = useMemo(() => {
    if (activeYear === "all") return items;
    return items.filter((item) => new Date(item.date).getUTCFullYear() === activeYear);
  }, [items, activeYear]);

  const grouped = useMemo(() => {
    const map = new Map<number, NewsItem[]>();
    for (const item of filtered) {
      const year = new Date(item.date).getUTCFullYear();
      if (!map.has(year)) map.set(year, []);
      map.get(year)!.push(item);
    }
    return Array.from(map.entries()).sort((a, b) => b[0] - a[0]);
  }, [filtered]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <PageHeader
        title="DATA SCIENCE APPLICATION IN ACTUARIAL SCIENCE"
        sectionLabel="News"
      />

      <section className="py-12 md:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          {isLoading ? (
            <div className="flex items-center justify-center min-h-[40vh]">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-muted-foreground text-lg">No news listed at this time.</p>
            </div>
          ) : (
            <div className="flex flex-col md:flex-row gap-10">
              <aside className="md:w-40 shrink-0">
                <nav className="sticky top-8 space-y-1 border-l border-border/60 pl-4">
                  <button
                    type="button"
                    onClick={() => setActiveYear("all")}
                    className={`block w-full text-left text-sm py-1.5 transition-colors ${
                      activeYear === "all"
                        ? "text-foreground font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    All
                  </button>
                  {years.map((year) => (
                    <button
                      key={year}
                      type="button"
                      onClick={() => setActiveYear(year)}
                      className={`block w-full text-left text-sm py-1.5 transition-colors ${
                        activeYear === year
                          ? "text-foreground font-semibold"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {year}
                    </button>
                  ))}
                </nav>
              </aside>

              <div className="flex-1 min-w-0 space-y-10">
                {grouped.map(([year, yearItems]) => (
                  <div key={year}>
                    <h2 className="text-xl font-bold text-foreground mb-4 tracking-wide">
                      {year}
                    </h2>
                    <ul className="divide-y divide-border/50 border-t border-b border-border/50">
                      {yearItems.map((item) => {
                        const titleNode = item.externalLink ? (
                          <a
                            href={item.externalLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-foreground hover:underline font-medium leading-snug"
                          >
                            {item.title}
                          </a>
                        ) : (
                          <span className="text-foreground font-medium leading-snug">
                            {item.title}
                          </span>
                        );

                        return (
                          <li
                            key={item.id}
                            className="py-4 flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-5"
                            data-testid={`news-item-${item.id}`}
                          >
                            <time className="sm:w-28 shrink-0 text-sm text-muted-foreground tabular-nums pt-0.5">
                              {formatNewsDate(item.date)}
                            </time>

                            <div className="flex-1 min-w-0 space-y-2">
                              <div className="flex flex-wrap items-start gap-2">
                                {titleNode}
                                {item.source && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-muted text-xs text-muted-foreground whitespace-nowrap">
                                    {item.source}
                                  </span>
                                )}
                              </div>
                              {item.description && (
                                <p className="text-sm text-muted-foreground leading-relaxed">
                                  {item.description}
                                </p>
                              )}
                              {item.imageUrl && (
                                <a
                                  href={item.imageUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="block mt-2"
                                  title="View full image"
                                >
                                  <img
                                    src={item.imageUrl}
                                    alt=""
                                    className="max-h-56 w-auto max-w-full object-contain rounded border border-border/50"
                                    loading="lazy"
                                  />
                                </a>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0 sm:pt-0.5">
                              {item.pptUrl && (
                                <a
                                  href={item.pptUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-border/60 text-muted-foreground hover:text-foreground hover:border-foreground/40 transition-colors"
                                  title="Download slides"
                                  aria-label="Download slides"
                                >
                                  <FileText className="h-4 w-4" />
                                </a>
                              )}
                              {item.externalLink && (
                                <a
                                  href={item.externalLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-border/60 text-muted-foreground hover:text-foreground hover:border-foreground/40 transition-colors"
                                  title="Open article"
                                  aria-label="Open article"
                                >
                                  <ExternalLink className="h-4 w-4" />
                                </a>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}
