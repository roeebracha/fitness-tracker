import { streamCoachReply } from "@/api/coach";
import { useEffect, useState, useRef } from "react";
import {
  ArrowUp,
  Copy,
  Mic,
  Plus,
  RefreshCw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";

const suggestions = [
  "Plan my week",
  "Analyze my last run",
  "Am I overtraining?",
  "Build a 10K plan",
];

export default function CoachChat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send(text) {
    if (!text.trim() || loading) return;

    const history = [...messages, { role: "user", content: text }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setLoading(true);

    try {
      await streamCoachReply(history, (chunk) => {
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          return [
            ...prev.slice(0, -1),
            { ...last, content: last.content + chunk },
          ];
        });
      });
    } catch (error) {
      setMessages((prev) => [
        ...prev.slice(0, -1),
        { role: "assistant", content: `⚠️ ${error.message}` },
      ]);
    } finally {
      setLoading(false);
    }
  }

  const composer = (
    <div className="mx-auto w-full max-w-3xl">
      <div className="grid gap-1 rounded-[28px] border border-input bg-background p-3 pl-4.5 shadow-sm focus-within:border-ring">
        <label htmlFor="coach-composer" className="sr-only">
          Ask about your training
        </label>
        <Textarea
          id="coach-composer"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about your training…"
          rows={1}
          className="field-sizing-content max-h-48 min-h-0 resize-none border-0 bg-transparent p-0 text-base shadow-none focus-visible:border-0 focus-visible:ring-0 dark:bg-transparent"
        />
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 rounded-full"
            aria-label="Add attachment"
          >
            <Plus className="size-4" />
          </Button>
          <Badge variant="outline" className="rounded-full font-normal">
            Context: last 28 days
          </Badge>
          <div className="flex-1" />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 rounded-full"
            aria-label="Dictate"
          >
            <Mic className="size-4" />
          </Button>
          <Button
            type="button"
            size="icon"
            className="size-8 rounded-full"
            aria-label="Send message"
            disabled={!input.trim() || loading}
            onClick={() => send(input)}          >
            <ArrowUp className="size-4" />
          </Button>
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        AI Coach can make mistakes. It is not medical advice.
      </p>
    </div>
  );

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 flex-col justify-center min-w-0 px-6 pb-3">
        <h1 className="mb-6 text-center text-[28px] font-semibold">
          What are we training today?
        </h1>
        {composer}
        <div className="mx-auto mt-4 flex max-w-3xl flex-wrap justify-center gap-2">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              className="inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm hover:bg-accent"
            >
              <Sparkles className="size-4 text-muted-foreground" />
              {s}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <ScrollArea className="flex-1">
        <div className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-8">
          {messages.map((m, i) =>
            m.role === "user" ? (
              <div
                key={i}
                className="self-end max-w-[75%] rounded-3xl bg-muted px-5 py-2.5 whitespace-pre-wrap"
              >
                {m.content}
              </div>
            ) : (
              <div key={i} className="flex gap-4">
                <div className="flex size-7 shrink-0 items-center justify-center rounded-full border">
                  <Sparkles className="size-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="leading-7 whitespace-pre-wrap">
                    {m.content}
                  </div>
                  <div className="mt-2 flex items-center gap-1 text-muted-foreground">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      aria-label="Copy message"
                    >
                      <Copy className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      aria-label="Good response"
                    >
                      <ThumbsUp className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      aria-label="Bad response"
                    >
                      <ThumbsDown className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      aria-label="Regenerate response"
                    >
                      <RefreshCw className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground"
                    >
                      Add to workouts
                    </Button>
                  </div>
                </div>
              </div>
            ),
          )}
          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      <div className="px-6 pb-3">{composer}</div>
    </div>
  );
}
