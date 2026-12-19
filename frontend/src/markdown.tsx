import React from 'react';
import { L } from './i18n';

/** Minimal, dependency-free Markdown renderer for AI output.
 *  Handles headings, bold/italic/code inline, lists, tables, code fences,
 *  and renders ```svg blocks as a live preview with the source below.
 *  All text is rendered through React, so raw HTML in model output is
 *  never injected into the page. */
function inline(text: string, keyPrefix: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    const key = `${keyPrefix}-${i}`;
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={key}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('`') && part.endsWith('`')) return <code key={key}>{part.slice(1, -1)}</code>;
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) return <em key={key}>{part.slice(1, -1)}</em>;
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

export function Markdown({ text }: { text: string }) {
  const blocks: React.ReactNode[] = [];
  const lines = text.split('\n');
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith('```')) {
      const lang = line.slice(3).trim();
      const buf: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].startsWith('```')) { buf.push(lines[i]); i += 1; }
      i += 1;
      const code = buf.join('\n');
      if (lang === 'svg' && code.includes('<svg')) {
        blocks.push(
          <div className="svg-preview" key={blocks.length}>
            <img alt={L('Pratinjau SVG')} src={`data:image/svg+xml;utf8,${encodeURIComponent(code)}`} />
            <a className="btn small" download="ace-design.svg"
               href={`data:image/svg+xml;utf8,${encodeURIComponent(code)}`}>{L('Unduh SVG')}</a>
          </div>);
      }
      blocks.push(<pre key={blocks.length}><code>{code}</code></pre>);
      continue;
    }
    const heading = line.match(/^(#{1,4})\s+(.*)/);
    if (heading) {
      const level = Math.min(heading[1].length + 1, 5);
      blocks.push(React.createElement(`h${level}`, { key: blocks.length },
        inline(heading[2], `h${blocks.length}`)));
      i += 1; continue;
    }
    if (line.trim().startsWith('|') && lines[i + 1]?.includes('---')) {
      const split = (l: string) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const head = split(line);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith('|')) { rows.push(split(lines[i])); i += 1; }
      blocks.push(
        <div className="table-wrap" key={blocks.length}><table>
          <thead><tr>{head.map((h, j) => <th key={j}>{inline(h, `th${j}`)}</th>)}</tr></thead>
          <tbody>{rows.map((r, ri) => (
            <tr key={ri}>{r.map((c, ci) => <td key={ci}>{inline(c, `td${ri}-${ci}`)}</td>)}</tr>))}
          </tbody></table></div>);
      continue;
    }
    if (/^\s*[-*]\s+/.test(line) || /^\s*\d+\.\s+/.test(line)) {
      const ordered = /^\s*\d+\.\s+/.test(line);
      const items: string[] = [];
      while (i < lines.length && (/^\s*[-*]\s+/.test(lines[i]) || /^\s*\d+\.\s+/.test(lines[i]))) {
        items.push(lines[i].replace(/^\s*(?:[-*]|\d+\.)\s+/, ''));
        i += 1;
      }
      const Tag = ordered ? 'ol' : 'ul';
      blocks.push(<Tag key={blocks.length}>
        {items.map((item, j) => <li key={j}>{inline(item, `li${blocks.length}-${j}`)}</li>)}
      </Tag>);
      continue;
    }
    if (line.trim() === '') { i += 1; continue; }
    blocks.push(<p key={blocks.length}>{inline(line, `p${blocks.length}`)}</p>);
    i += 1;
  }
  return <div className="markdown">{blocks}</div>;
}
