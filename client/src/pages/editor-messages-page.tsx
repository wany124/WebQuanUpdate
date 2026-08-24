import { useQuery } from "@tanstack/react-query";
import { Mail, RefreshCw, Clock, User, Inbox } from "lucide-react";
import { EditorLayout } from "./editor-page";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { queryClient } from "@/lib/queryClient";
import type { ContactMessage } from "@shared/schema";

function formatSentAt(value?: string | Date | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function EditorMessagesPage() {
  const {
    data: messages = [],
    isLoading,
    isFetching,
    isError,
    error,
  } = useQuery<ContactMessage[]>({
    queryKey: ["/api/contact"],
  });

  return (
    <EditorLayout>
      <div className="p-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Message Center</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Messages sent through the public contact form
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() =>
              void queryClient.invalidateQueries({ queryKey: ["/api/contact"] })
            }
            disabled={isFetching}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Inbox className="h-5 w-5" />
              Inbox ({isLoading ? "…" : messages.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-sm text-muted-foreground py-8 text-center">Loading messages…</p>
            ) : isError ? (
              <div className="text-center py-12 text-muted-foreground space-y-2">
                <Mail className="h-10 w-10 mx-auto mb-3 opacity-50" />
                <p className="text-foreground font-medium">Couldn’t load messages</p>
                <p className="text-sm">
                  {error instanceof Error ? error.message : "Request failed"}
                </p>
                <p className="text-sm">Try signing out and signing back in.</p>
              </div>
            ) : messages.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Mail className="h-10 w-10 mx-auto mb-3 opacity-50" />
                <p>No messages yet.</p>
              </div>
            ) : (
              <ul className="space-y-4">
                {messages.map((msg) => (
                  <li
                    key={msg.id}
                    className="border border-border rounded-lg p-4 space-y-3"
                    data-testid={`contact-message-${msg.id}`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <p className="font-semibold text-foreground flex items-center gap-2">
                          <User className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span className="truncate">{msg.name}</span>
                        </p>
                        <a
                          href={`mailto:${msg.email}`}
                          className="text-sm text-primary hover:underline break-all"
                        >
                          {msg.email}
                        </a>
                      </div>
                      <p className="text-sm text-muted-foreground flex items-center gap-1.5 shrink-0">
                        <Clock className="h-4 w-4" />
                        <time dateTime={msg.createdAt ? new Date(msg.createdAt).toISOString() : undefined}>
                          {formatSentAt(msg.createdAt)}
                        </time>
                      </p>
                    </div>

                    {msg.subject && (
                      <p className="text-sm">
                        <span className="text-muted-foreground">Subject: </span>
                        <span className="font-medium text-foreground">{msg.subject}</span>
                      </p>
                    )}

                    <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed border-t border-border/50 pt-3">
                      {msg.message}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </EditorLayout>
  );
}
