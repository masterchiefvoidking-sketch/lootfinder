"use client";

import { useState, useRef, useEffect } from "react";
import { Bot, Send, Loader2, Mic } from "lucide-react";
import { isSpeechRecognitionSupported, transcribeFromSpeechRecognition } from "@/lib/mobile/client/voice";
import { askLootLordAction } from "@/app/copilot/actions";
import type { CopilotResponse } from "@/lib/copilot/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

function sessionId() {
  if (typeof window === "undefined") return "ssr";
  const key = "lootlord-session";
  let id = sessionStorage.getItem(key);
  if (!id) {
    id = `ls-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    sessionStorage.setItem(key, id);
  }
  return id;
}

interface Message {
  role: "user" | "assistant";
  content: string;
  response?: CopilotResponse;
}

const STARTERS = [
  "What should I work on today?",
  "Show expiring opportunities",
  "Which connector is failing?",
  "Summarize today's activity",
];

export function CopilotPanel({ opportunityId, projectId }: { opportunityId?: string; projectId?: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send(text: string) {
    if (!text.trim() || loading) return;
    setMessages((m) => [...m, { role: "user", content: text }]);
    setInput("");
    setLoading(true);
    try {
      const response = await askLootLordAction(text, sessionId(), { opportunityId, projectId });
      setMessages((m) => [
        ...m,
        { role: "assistant", content: response.summary, response },
      ]);
    } catch (err) {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: err instanceof Error ? err.message : "Request failed" },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="flex flex-col h-[min(70vh,640px)]">
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Bot className="h-5 w-5 text-primary" />
          LootLord
          <span className="text-xs font-normal text-muted-foreground">Executive Intelligence</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col flex-1 min-h-0 gap-3">
        <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-sm">
          {messages.length === 0 && (
            <div className="space-y-2">
              <p className="text-muted-foreground">
                Ask about priorities, opportunities, funding, connectors, and more. Answers are grounded in your data.
              </p>
              <div className="flex flex-wrap gap-2">
                {STARTERS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className="text-xs rounded-full border border-border px-3 py-1 hover:bg-muted"
                    onClick={() => send(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div
              key={i}
              className={`rounded-lg px-3 py-2 ${m.role === "user" ? "bg-primary/10 ml-8" : "bg-muted/50 mr-4"}`}
            >
              <p className="whitespace-pre-wrap">{m.content}</p>
              {m.response?.sections.map((s) => (
                <div key={s.heading} className="mt-2 border-t border-border/50 pt-2">
                  <p className="font-medium text-xs">{s.heading}</p>
                  <p className="text-muted-foreground text-xs mt-0.5">{s.body}</p>
                  {s.bullets && s.bullets.length > 0 && (
                    <ul className="list-disc list-inside text-xs text-muted-foreground mt-1">
                      {s.bullets.map((b, j) => (
                        <li key={j}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
              {m.response?.grounding && (
                <p className="text-[10px] text-muted-foreground mt-2">
                  Modules: {m.response.grounding.modulesConsulted.join(", ")} ·{" "}
                  {m.response.grounding.evidence.length} evidence sources
                </p>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-muted-foreground text-xs">
              <Loader2 className="h-3 w-3 animate-spin" />
              Consulting canonical systems…
            </div>
          )}
          <div ref={bottomRef} />
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <input
            className="flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
            placeholder="Ask LootLord…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            aria-label="Ask LootLord"
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading || !isSpeechRecognitionSupported()}
            aria-label="Voice input"
            className="min-h-[44px] min-w-[44px]"
            onClick={() => {
              void transcribeFromSpeechRecognition()
                .then((text) => setInput((prev) => (prev ? `${prev} ${text}` : text)))
                .catch(() => setInput((prev) => prev));
            }}
          >
            <Mic className="h-4 w-4" />
          </Button>
          <Button type="submit" size="sm" disabled={loading || !input.trim()} className="min-h-[44px] min-w-[44px]">
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
