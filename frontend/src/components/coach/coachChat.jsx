import { sendCoachFeedback, streamCoachReply } from "@/api/coach";
import { useEffect, useState, useRef } from "react";
import {
  ArrowUp,
  Check,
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
import Markdown from "./Markdown";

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
  const [copiedIndex, setCopiedIndex] = useState(null);
  // Thumbs rating per assistant message, keyed by its index in `messages`.
  const [ratings, setRatings] = useState({});
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages]);

  // Streams a fresh assistant reply for `history`, which must end with the
  // user turn being answered. Used by both send and regenerate.
  async function runTurn(history) {
    setMessages([...history, { role: "assistant", content: "" }]);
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
      inputRef.current?.focus();
    }
  }

  function send(text) {
    if (!text.trim() || loading) return;
    setInput("");
    runTurn([...messages, { role: "user", content: text.trim() }]);
  }

  // Replays the turn that produced message `index`, discarding that reply and
  // anything after it, along with the ratings that no longer apply.
  function regenerate(index) {
    if (loading) return;
    setRatings((prev) =>
      Object.fromEntries(
        Object.entries(prev).filter(([key]) => Number(key) < index),
      ),
    );
    runTurn(messages.slice(0, index));
  }

  async function rate(index, rating) {
    // Clicking the active thumb clears it; the server keeps the last value.
    const next = ratings[index] === rating ? null : rating;
    setRatings((prev) => ({ ...prev, [index]: next }));
    if (!next) return;

    const previousUser = messages
      .slice(0, index)
      .findLast((m) => m.role === "user");

    try {
      await sendCoachFeedback({
        rating: next,
        answer: messages[index].content,
        question: previousUser?.content || "",
      });
    } catch {
      // Keep the thumb lit — a dropped rating is not worth interrupting over.
    }
  }

  function handleKeyDown(e) {
    // Enter sends, Shift+Enter inserts a newline. Skip while an IME
    // (Hebrew/other composed input) still has an active composition.
    if (e.key !== "Enter" || e.shiftKey) return;
    if (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229) return;
    e.preventDefault();
    send(input);
  }

  async function copyMessage(text, index) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 1500);
    } catch {
      /* clipboard unavailable — nothing useful to show */
    }
  }

  const composer = (
    <div className="mx-auto w-full max-w-3xl">
      <div className="grid gap-1 rounded-[28px] border border-input bg-background p-3 pl-4.5 shadow-sm transition-colors focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/25">
        <label htmlFor="coach-composer" className="sr-only">
          Ask about your training
        </label>
        <textarea
          id="coach-composer"
          ref={inputRef}
          dir="auto"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about your training…"
          rows={1}
          autoComplete="off"
          spellCheck="false"
          className="field-sizing-content max-h-48 min-h-7 w-full resize-none border-0 bg-transparent p-0 text-base leading-7 text-foreground caret-foreground outline-none placeholder:text-muted-foreground focus:outline-none focus-visible:outline-none"
          style={{ caretColor: "var(--foreground)" }}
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
            onClick={() => send(input)}
          >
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
      <div className="flex min-w-0 flex-1 flex-col justify-center px-6 pb-3">
        <h1 className="mb-6 text-center text-[28px] font-semibold">
          What are we training today?
        </h1>
        {composer}
        <div className="mx-auto mt-4 flex max-w-3xl flex-wrap justify-center gap-2">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => send(s)}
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
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <ScrollArea className="min-h-0 flex-1">
        <div className="mx-auto flex max-w-3xl flex-col gap-8 px-6 pt-6 pb-8">
          {messages.map((m, i) => {
            const isStreaming =
              loading && i === messages.length - 1 && m.role === "assistant";

            return m.role === "user" ? (
              <div
                key={i}
                dir="auto"
                className="self-end max-w-[75%] rounded-3xl bg-muted px-5 py-2.5 text-start whitespace-pre-wrap"
              >
                {m.content}
              </div>
            ) : (
              <div key={i} className="flex gap-4">
                <div className="flex size-7 shrink-0 items-center justify-center rounded-full border">
                  <Sparkles className="size-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  {m.content ? (
                    <Markdown content={m.content} />
                  ) : (
                    <div className="flex h-7 items-center gap-1.5">
                      <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
                      <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
                      <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground" />
                    </div>
                  )}

                  {!isStreaming && m.content && (
                    <div className="mt-2 flex items-center gap-1 text-muted-foreground">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        aria-label="Copy message"
                        onClick={() => copyMessage(m.content, i)}
                      >
                        {copiedIndex === i ? (
                          <Check className="size-4" />
                        ) : (
                          <Copy className="size-4" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className={
                          ratings[i] === "up" ? "size-8 text-foreground" : "size-8"
                        }
                        aria-label="Good response"
                        aria-pressed={ratings[i] === "up"}
                        onClick={() => rate(i, "up")}
                      >
                        <ThumbsUp
                          className="size-4"
                          fill={ratings[i] === "up" ? "currentColor" : "none"}
                        />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className={
                          ratings[i] === "down" ? "size-8 text-foreground" : "size-8"
                        }
                        aria-label="Bad response"
                        aria-pressed={ratings[i] === "down"}
                        onClick={() => rate(i, "down")}
                      >
                        <ThumbsDown
                          className="size-4"
                          fill={ratings[i] === "down" ? "currentColor" : "none"}
                        />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        aria-label="Regenerate response"
                        disabled={loading}
                        onClick={() => regenerate(i)}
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
                  )}
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      <div className="shrink-0 bg-background px-6 pt-2 pb-3">{composer}</div>
    </div>
  );
}
