/**
 * Minimal streaming-safe markdown renderer for coach replies.
 *
 * The model emits markdown (###, **bold**, - bullets, 1. lists, `code`).
 * Rendering it as styled elements keeps the transcript clean instead of
 * leaking raw syntax characters into the text. Re-parses on every render so
 * half-finished markup mid-stream degrades to plain text rather than breaking.
 */

const INLINE = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|`[^`\n]+`|\[[^\]\n]+\]\([^)\s]+\))/g;

function renderInline(text, keyPrefix) {
  const out = [];
  let i = 0;

  for (const part of text.split(INLINE)) {
    if (!part) continue;
    const key = `${keyPrefix}-${i++}`;

    if (
      (part.startsWith("**") && part.endsWith("**") && part.length > 4) ||
      (part.startsWith("__") && part.endsWith("__") && part.length > 4)
    ) {
      out.push(
        <strong key={key} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>,
      );
      continue;
    }

    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      out.push(
        <em key={key} className="italic">
          {part.slice(1, -1)}
        </em>,
      );
      continue;
    }

    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      out.push(
        <code
          key={key}
          dir="ltr"
          className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.875em]"
        >
          {part.slice(1, -1)}
        </code>,
      );
      continue;
    }

    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (link) {
      out.push(
        <a
          key={key}
          href={link[2]}
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2 hover:text-foreground"
        >
          {link[1]}
        </a>,
      );
      continue;
    }

    out.push(<span key={key}>{part}</span>);
  }

  return out;
}

const HEADING_SIZES = {
  1: "text-xl font-semibold",
  2: "text-lg font-semibold",
  3: "text-base font-semibold",
  4: "text-base font-semibold",
  5: "text-sm font-semibold",
  6: "text-sm font-semibold",
};

/** Groups raw lines into blocks: paragraphs, headings, lists, code fences, rules. */
function toBlocks(markdown) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let paragraph = [];
  let list = null;
  let code = null;

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ type: "p", lines: paragraph });
      paragraph = [];
    }
  };
  const flushList = () => {
    if (list) {
      blocks.push(list);
      list = null;
    }
  };
  const flush = () => {
    flushParagraph();
    flushList();
  };

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      if (code) {
        blocks.push(code);
        code = null;
      } else {
        flush();
        code = { type: "code", lines: [] };
      }
      continue;
    }
    if (code) {
      code.lines.push(line);
      continue;
    }

    if (!line.trim()) {
      flush();
      continue;
    }

    if (/^\s*([-*_])\s*\1\s*\1[\s-*_]*$/.test(line)) {
      flush();
      blocks.push({ type: "hr" });
      continue;
    }

    const heading = /^\s*(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      flush();
      blocks.push({
        type: "h",
        level: heading[1].length,
        text: heading[2].replace(/\s*#+\s*$/, ""),
      });
      continue;
    }

    const bullet = /^\s*[-*•]\s+(.*)$/.exec(line);
    if (bullet) {
      flushParagraph();
      if (list?.type !== "ul") {
        flushList();
        list = { type: "ul", items: [] };
      }
      list.items.push(bullet[1]);
      continue;
    }

    const ordered = /^\s*(\d+)[.)]\s+(.*)$/.exec(line);
    if (ordered) {
      flushParagraph();
      if (list?.type !== "ol") {
        flushList();
        list = { type: "ol", items: [], start: Number(ordered[1]) };
      }
      list.items.push(ordered[2]);
      continue;
    }

    // Continuation of a list item wraps into that item, not a new paragraph.
    if (list && /^\s{2,}\S/.test(line)) {
      list.items[list.items.length - 1] += ` ${line.trim()}`;
      continue;
    }

    flushList();
    paragraph.push(line.trim());
  }

  if (code) blocks.push(code);
  flush();
  return blocks;
}

export default function Markdown({ content, className = "" }) {
  const blocks = toBlocks(content);

  return (
    <div dir="auto" className={`flex flex-col gap-3 text-start ${className}`}>
      {blocks.map((block, i) => {
        const key = `b${i}`;

        if (block.type === "h") {
          const Tag = `h${Math.min(block.level + 1, 6)}`;
          return (
            <Tag
              key={key}
              dir="auto"
              className={`${HEADING_SIZES[block.level]} mt-2 first:mt-0 text-foreground`}
            >
              {renderInline(block.text, key)}
            </Tag>
          );
        }

        if (block.type === "hr") {
          return <hr key={key} className="border-border" />;
        }

        if (block.type === "code") {
          return (
            <pre
              key={key}
              dir="ltr"
              className="overflow-x-auto rounded-xl border bg-muted/60 p-3 text-left font-mono text-sm"
            >
              <code>{block.lines.join("\n")}</code>
            </pre>
          );
        }

        if (block.type === "ul" || block.type === "ol") {
          const Tag = block.type;
          return (
            <Tag
              key={key}
              dir="auto"
              start={block.start}
              className={`flex flex-col gap-1.5 ps-5 leading-7 ${
                block.type === "ul" ? "list-disc" : "list-decimal"
              } marker:text-muted-foreground`}
            >
              {block.items.map((item, j) => (
                <li key={`${key}-${j}`} dir="auto" className="ps-1">
                  {renderInline(item, `${key}-${j}`)}
                </li>
              ))}
            </Tag>
          );
        }

        return (
          <p key={key} dir="auto" className="leading-7 whitespace-pre-wrap">
            {renderInline(block.lines.join("\n"), key)}
          </p>
        );
      })}
    </div>
  );
}
