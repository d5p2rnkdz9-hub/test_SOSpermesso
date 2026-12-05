import type { ReactNode } from 'react';

/**
 * Minimal markdown for chatbot replies: ### headings, "- " and "1." lists,
 * paragraphs, **bold**, [text](url) and bare URLs. Every block has dir="auto",
 * so Arabic, Urdu and Farsi replies read right to left. Everything is rendered as React nodes — never as
 * HTML — so model output cannot inject markup. Links: only http(s) and
 * same-site relative paths; internal /it/pro/... links open in the same tab.
 */

// **bold** (may contain links), [text](url) with one level of balanced parentheses
// in the URL, bare http(s) URLs (trailing punctuation stays outside the link) and *italic*.
const INLINE_RE =
  /(\*\*(?:(?!\*\*).)+\*\*)|(\[[^\]]+\]\((?:https?:\/\/|\/)(?:[^()\s]|\([^()\s]*\))+\))|(https?:\/\/[^\s<>()[\]]*[^\s<>()[\].,;:!?'"»])|((?<![*\w])\*(?![\s*])[^*\n]+?(?<!\s)\*(?![*\w]))/g;

function safeHref(url: string): string | null {
  if (url.includes('\\')) return null;
  if (url.startsWith('/') && !url.startsWith('//')) return url;
  if (/^https?:\/\//i.test(url)) return url;
  return null;
}

function link(label: ReactNode, url: string, key: number): ReactNode {
  const href = safeHref(url);
  if (!href) return label;
  const external = href.startsWith('http');
  return (
    <a
      key={key}
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      className="font-semibold text-foreground underline decoration-2 underline-offset-2 [overflow-wrap:anywhere]"
    >
      {label}
    </a>
  );
}

export function renderInline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const m of text.matchAll(INLINE_RE)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push(text.slice(last, idx));
    const token = m[0];
    if (m[1]) {
      out.push(<strong key={key++}>{renderInline(token.slice(2, -2))}</strong>);
    } else if (m[2]) {
      const close = token.indexOf('](');
      out.push(link(token.slice(1, close), token.slice(close + 2, -1), key++));
    } else if (m[3]) {
      out.push(link(token, token, key++));
    } else {
      out.push(<em key={key++}>{token.slice(1, -1)}</em>);
    }
    last = idx + token.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ text }: { text: string }) {
  const lines = text.replace(/\r/g, '').split('\n');
  const blocks: ReactNode[] = [];
  let para: string[] = [];
  let list: string[] = [];
  let ordered = false;
  let key = 0;

  const flushPara = () => {
    if (para.length) {
      blocks.push(
        <p key={key++} dir="auto">
          {renderInline(para.join(' '))}
        </p>,
      );
      para = [];
    }
  };
  const flushList = () => {
    if (list.length) {
      const items = list.map((item, i) => (
        <li key={i} dir="auto">
          {renderInline(item)}
        </li>
      ));
      blocks.push(
        ordered ? (
          <ol key={key++} className="ms-5 list-decimal space-y-1">
            {items}
          </ol>
        ) : (
          <ul key={key++} className="ms-5 list-disc space-y-1">
            {items}
          </ul>
        ),
      );
      list = [];
    }
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    const heading = /^#{1,6}\s+(.*)$/.exec(line);
    const bullet = /^\s*[-*•]\s+(.*)$/.exec(line);
    const numbered = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    if (!line.trim()) {
      flushPara();
      flushList();
    } else if (heading) {
      flushPara();
      flushList();
      blocks.push(
        <h4 key={key++} dir="auto" className="mt-1 font-extrabold text-foreground">
          {renderInline(heading[1])}
        </h4>,
      );
    } else if (bullet || numbered) {
      flushPara();
      if (list.length && ordered !== !bullet) flushList();
      ordered = !bullet;
      list.push((bullet ?? numbered)![1]);
    } else {
      flushList();
      para.push(line.trim());
    }
  }
  flushPara();
  flushList();
  return <div className="flex flex-col gap-2 text-[15px] leading-relaxed">{blocks}</div>;
}
