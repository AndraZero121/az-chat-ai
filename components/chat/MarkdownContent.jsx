"use client";

import * as React from "react";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from "@/components/ui/code-block";
import { useHighlightedCode } from "@/hooks/use-highlighted-code";

function HighlightedCodeBlock({ language, code }) {
  const normalizedLang = (language || "").trim().split(/\s+/)[0] || "text";
  const lines = useHighlightedCode(code, normalizedLang);

  return (
    <CodeBlock className="my-2 bg-card">
      <CodeBlockHeader>
        <CodeBlockTitle>{normalizedLang}</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton value={code} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent lineNumbers className="max-h-96">
        {lines.map((line, index) => (
          <CodeBlockLine key={index}>{line}</CodeBlockLine>
        ))}
      </CodeBlockContent>
    </CodeBlock>
  );
}

function renderInline(text) {
  const pattern =
    /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;
  const parts = text.split(pattern);

  return parts.map((part, index) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      return (
        <code
          key={index}
          className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
      return (
        <strong key={index} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith("*") && part.endsWith("*") && part.length >= 2) {
      return (
        <em key={index} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }

    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={index}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-primary underline underline-offset-4 hover:opacity-80"
        >
          {linkMatch[1]}
        </a>
      );
    }

    return part;
  });
}

function renderTextBlocks(text, keyPrefix) {
  const lines = text.split(/\r?\n/);
  const blocks = [];
  let listType = null;
  let listItems = [];
  let paragraphLines = [];

  function flushParagraph() {
    if (paragraphLines.length === 0) return;
    blocks.push(
      <p key={`${keyPrefix}-p-${blocks.length}`} className="leading-relaxed">
        {renderInline(paragraphLines.join("\n"))}
      </p>
    );
    paragraphLines = [];
  }

  function flushList() {
    if (listItems.length === 0) return;
    const Tag = listType === "ol" ? "ol" : "ul";
    const listClass =
      listType === "ol"
        ? "flex list-decimal flex-col gap-1.5 pl-5 leading-relaxed"
        : "flex list-disc flex-col gap-1.5 pl-5 leading-relaxed";

    blocks.push(
      <Tag key={`${keyPrefix}-list-${blocks.length}`} className={listClass}>
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInline(item)}</li>
        ))}
      </Tag>
    );
    listType = null;
    listItems = [];
  }

  for (const line of lines) {
    const trimmed = line.trim();

    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      flushParagraph();
      flushList();
      const level = headingMatch[1].length;
      const HeadingTag = level === 1 ? "h2" : level === 2 ? "h3" : "h4";
      const sizeClass =
        level === 1
          ? "text-base font-semibold tracking-tight"
          : level === 2
            ? "text-sm font-semibold tracking-tight"
            : "text-sm font-medium";

      blocks.push(
        <HeadingTag key={`${keyPrefix}-h-${blocks.length}`} className={sizeClass}>
          {renderInline(headingMatch[2])}
        </HeadingTag>
      );
      continue;
    }

    const ulMatch = trimmed.match(/^[-*]\s+(.+)$/);
    if (ulMatch) {
      flushParagraph();
      if (listType && listType !== "ul") {
        flushList();
      }
      listType = "ul";
      listItems.push(ulMatch[1]);
      continue;
    }

    const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (olMatch) {
      flushParagraph();
      if (listType && listType !== "ol") {
        flushList();
      }
      listType = "ol";
      listItems.push(olMatch[1]);
      continue;
    }

    const quoteMatch = trimmed.match(/^>\s?(.*)$/);
    if (quoteMatch) {
      flushParagraph();
      flushList();
      blocks.push(
        <blockquote
          key={`${keyPrefix}-q-${blocks.length}`}
          className="border-l-2 border-border pl-3 text-muted-foreground italic"
        >
          {renderInline(quoteMatch[1])}
        </blockquote>
      );
      continue;
    }

    flushList();
    paragraphLines.push(line);
  }

  flushParagraph();
  flushList();

  return blocks;
}

export function MarkdownContent({ content }) {
  const segments = content.split(/```([^\n`]*)\r?\n([\s\S]*?)```/g);
  const elements = [];

  for (let i = 0; i < segments.length; i += 3) {
    const textPart = segments[i];
    if (textPart && textPart.trim()) {
      elements.push(...renderTextBlocks(textPart, `seg-${i}`));
    }

    const language = segments[i + 1];
    const code = segments[i + 2];
    if (code !== undefined) {
      elements.push(
        <HighlightedCodeBlock
          key={`code-${i}`}
          language={language}
          code={code.replace(/\r?\n$/, "")}
        />
      );
    }
  }

  return (
    <div className="flex flex-col gap-3 whitespace-pre-wrap break-words">
      {elements}
    </div>
  );
}
