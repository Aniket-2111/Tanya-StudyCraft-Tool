'use client';

import React from 'react';
import { isSafeExternalUrl } from '@studycraft/shared';

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push(
        <strong key={key++} className="font-semibold text-neutral-900 dark:text-white">
          {raw.slice(2, -2)}
        </strong>
      );
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      tokens.push(<em key={key++}>{raw.slice(1, -1)}</em>);
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push(
        <code
          key={key++}
          className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[0.88em] text-neutral-900 dark:bg-neutral-800 dark:text-neutral-400"
        >
          {raw.slice(1, -1)}
        </code>
      );
    } else if (raw.startsWith('[')) {
      const m = raw.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (m && isSafeExternalUrl(m[2])) {
        tokens.push(
          <a
            key={key++}
            href={m[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-neutral-900 underline hover:text-neutral-900 dark:text-neutral-400"
          >
            {m[1]}
          </a>
        );
      } else {
        tokens.push(raw);
      }
    }
    lastIndex = match.index + raw.length;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

/**
 * Pure React Markdown renderer — intentionally avoids dangerouslySetInnerHTML
 * so user notes and AI output are rendered safely against XSS.
 */
export function SafeMarkdown({ content }: { content: string }) {
  if (!content.trim()) {
    return <p className="text-sm italic text-neutral-400">Nothing to preview yet.</p>;
  }

  const lines = content.split(/\r?\n/);
  const elements: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.trim().startsWith('```')) {
      const lang = line.trim().slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // Skip closing fence
      elements.push(
        <div key={key++} className="my-3 overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800">
          {lang && (
            <div className="bg-neutral-100 px-3 py-1 text-[11px] font-medium uppercase tracking-wide text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
              {lang}
            </div>
          )}
          <pre className="overflow-x-auto bg-neutral-950 p-3.5 text-xs leading-relaxed text-neutral-100">
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>
      );
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    // Headings
    if (line.startsWith('### ')) {
      elements.push(
        <h3 key={key++} className="mt-4 mb-1.5 text-base font-semibold text-neutral-900 dark:text-white">
          {renderInline(line.slice(4))}
        </h3>
      );
      i++;
      continue;
    }
    if (line.startsWith('## ')) {
      elements.push(
        <h2 key={key++} className="mt-5 mb-2 text-lg font-bold text-neutral-900 dark:text-white">
          {renderInline(line.slice(3))}
        </h2>
      );
      i++;
      continue;
    }
    if (line.startsWith('# ')) {
      elements.push(
        <h1 key={key++} className="mt-5 mb-2 text-2xl font-bold text-neutral-900 dark:text-white">
          {renderInline(line.slice(2))}
        </h1>
      );
      i++;
      continue;
    }

    // Blockquote
    if (line.startsWith('> ')) {
      elements.push(
        <blockquote
          key={key++}
          className="my-2 border-l-4 border-neutral-700 bg-neutral-100/50 px-3.5 py-2 text-sm text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900/30 dark:text-neutral-300"
        >
          {renderInline(line.slice(2))}
        </blockquote>
      );
      i++;
      continue;
    }

    // Bullet / checklist
    if (/^[-*]\s+/.test(line)) {
      const items: React.ReactNode[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
        const text = lines[i].replace(/^[-*]\s+/, '');
        const check = text.match(/^\[([ xX])\]\s+(.*)$/);
        if (check) {
          const checked = check[1].toLowerCase() === 'x';
          items.push(
            <li key={i} className="flex items-start gap-2 list-none">
              <input type="checkbox" checked={checked} readOnly className="mt-1 rounded accent-neutral-900" />
              <span className={checked ? 'line-through text-neutral-400' : ''}>{renderInline(check[2])}</span>
            </li>
          );
        } else {
          items.push(<li key={i}>{renderInline(text)}</li>);
        }
        i++;
      }
      elements.push(
        <ul key={key++} className="my-2 ml-5 list-disc space-y-1 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
          {items}
        </ul>
      );
      continue;
    }

    // Numbered list
    if (/^\d+\.\s+/.test(line)) {
      const items: React.ReactNode[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        items.push(<li key={i}>{renderInline(lines[i].replace(/^\d+\.\s+/, ''))}</li>);
        i++;
      }
      elements.push(
        <ol key={key++} className="my-2 ml-5 list-decimal space-y-1 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
          {items}
        </ol>
      );
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(line.trim())) {
      elements.push(<hr key={key++} className="my-4 border-neutral-200 dark:border-neutral-800" />);
      i++;
      continue;
    }

    elements.push(
      <p key={key++} className="my-2 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
        {renderInline(line)}
      </p>
    );
    i++;
  }

  return <div className="space-y-0.5">{elements}</div>;
}
