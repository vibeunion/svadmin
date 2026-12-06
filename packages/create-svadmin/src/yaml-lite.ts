/**
 * Lightweight zero-dependency YAML subset parser tailored for OpenAPI 3.x / Swagger specs.
 * Supports nested block mappings, block sequences (`- item`), inline objects/arrays, scalars,
 * quoted strings, numbers, booleans, null, and comments.
 */

interface TokenLine {
  indent: number;
  text: string;
}

function stripComment(line: string): string {
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line.charAt(i);
    if (quote) {
      if (ch === '\\') {
        i += 1;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '#' && (i === 0 || /\s/.test(line.charAt(i - 1)))) {
      return line.slice(0, i);
    }
  }
  return line;
}

function splitInlineTopLevel(input: string): string[] {
  const parts: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  let depth = 0;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charAt(i);
    if (quote) {
      current += ch;
      if (ch === '\\' && i + 1 < input.length) {
        current += input.charAt(i + 1);
        i += 1;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
    } else if (ch === '[' || ch === '{') {
      depth += 1;
      current += ch;
    } else if (ch === ']' || ch === '}') {
      depth = Math.max(0, depth - 1);
      current += ch;
    } else if (ch === ',' && depth === 0) {
      if (current.trim()) parts.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function splitKeyValue(text: string): { key: string; rest: string } | null {
  let quote: '"' | "'" | null = null;
  let depth = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text.charAt(i);
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '[' || ch === '{') depth += 1;
    else if (ch === ']' || ch === '}') depth = Math.max(0, depth - 1);
    else if (ch === ':' && depth === 0) {
      const next = text[i + 1];
      if (next === undefined || /\s/.test(next)) {
        const rawKey = text.slice(0, i).trim();
        const key = String(parseScalar(rawKey));
        return { key, rest: text.slice(i + 1).trim() };
      }
    }
  }
  return null;
}

function parseScalar(raw: string): unknown {
  const s = raw.trim();
  if (!s || s === 'null' || s === '~') return null;
  if (s === 'true') return true;
  if (s === 'false') return false;
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    const inner = s.slice(1, -1);
    return s.startsWith('"') ? inner.replace(/\\"/g, '"').replace(/\\\\/g, '\\') : inner.replace(/''/g, "'");
  }
  if (s.startsWith('[') && s.endsWith(']')) {
    const body = s.slice(1, -1).trim();
    return body ? splitInlineTopLevel(body).map(parseScalar) : [];
  }
  if (s.startsWith('{') && s.endsWith('}')) {
    const body = s.slice(1, -1).trim();
    const obj: Record<string, unknown> = {};
    if (!body) return obj;
    for (const pair of splitInlineTopLevel(body)) {
      const kv = splitKeyValue(pair);
      if (kv) obj[kv.key] = parseScalar(kv.rest);
    }
    return obj;
  }
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(s)) {
    return Number(s);
  }
  return s;
}

export function parseYamlLite(source: string): unknown {
  const lines: TokenLine[] = [];
  for (const rawLine of source.split(/\r?\n/)) {
    const cleaned = stripComment(rawLine).replace(/\t/g, '  ');
    const trimmed = cleaned.trim();
    if (!trimmed || trimmed === '---' || trimmed === '...') continue;
    const indent = cleaned.length - cleaned.trimStart().length;
    lines.push({ indent, text: trimmed });
  }
  if (lines.length === 0) return {};

  let cursor = 0;

  function parseBlock(minIndent: number): unknown {
    const first = lines[cursor];
    if (!first || first.indent < minIndent) return null;
    if (first.text === '-' || first.text.startsWith('- ')) {
      return parseSequence(first.indent);
    }
    return parseMapping(first.indent);
  }

  function parseSequence(seqIndent: number): unknown[] {
    const result: unknown[] = [];
    while (cursor < lines.length) {
      const line = lines[cursor];
      if (!line || line.indent < seqIndent) break;
      if (line.indent !== seqIndent || (!line.text.startsWith('- ') && line.text !== '-')) break;
      const afterDash = line.text === '-' ? '' : line.text.slice(2).trim();
      cursor += 1;

      if (!afterDash) {
        const next = lines[cursor];
        if (next && next.indent > seqIndent) {
          result.push(parseBlock(next.indent));
        } else {
          result.push(null);
        }
        continue;
      }

      const inlineKv = splitKeyValue(afterDash);
      if (inlineKv) {
        const obj: Record<string, unknown> = {};
        if (inlineKv.rest) {
          obj[inlineKv.key] = parseScalar(inlineKv.rest);
        } else {
          const next = lines[cursor];
          obj[inlineKv.key] = next && next.indent > seqIndent + 1 ? parseBlock(next.indent) : null;
        }
        const siblingIndent = seqIndent + 2;
        while (cursor < lines.length) {
          const subLine = lines[cursor];
          if (!subLine || subLine.indent < siblingIndent || subLine.text.startsWith('- ') || subLine.indent !== siblingIndent) break;
          const kv = splitKeyValue(subLine.text);
          if (!kv) break;
          cursor += 1;
          if (kv.rest) {
            obj[kv.key] = parseScalar(kv.rest);
          } else {
            const next = lines[cursor];
            obj[kv.key] = next && next.indent > siblingIndent ? parseBlock(next.indent) : null;
          }
        }
        result.push(obj);
      } else {
        result.push(parseScalar(afterDash));
      }
    }
    return result;
  }

  function parseMapping(mapIndent: number): Record<string, unknown> {
    const obj: Record<string, unknown> = {};
    while (cursor < lines.length) {
      const line = lines[cursor];
      if (!line || line.indent < mapIndent) break;
      if (line.indent > mapIndent || line.text === '-' || line.text.startsWith('- ')) break;
      const kv = splitKeyValue(line.text);
      if (!kv) {
        cursor += 1;
        continue;
      }
      cursor += 1;
      if (kv.rest && kv.rest !== '|' && kv.rest !== '>') {
        obj[kv.key] = parseScalar(kv.rest);
      } else if (kv.rest === '|' || kv.rest === '>') {
        const blockLines: string[] = [];
        const base = lines[cursor]?.indent ?? mapIndent + 2;
        while (cursor < lines.length) {
          const nextLine = lines[cursor];
          if (!nextLine || nextLine.indent < base) break;
          blockLines.push(nextLine.text);
          cursor += 1;
        }
        obj[kv.key] = blockLines.join(kv.rest === '|' ? '\n' : ' ');
      } else {
        const next = lines[cursor];
        if (next && (next.indent > mapIndent || (next.indent === mapIndent && (next.text === '-' || next.text.startsWith('- '))))) {
          obj[kv.key] = parseBlock(next.indent);
        } else {
          obj[kv.key] = {};
        }
      }
    }
    return obj;
  }

  const rootIndent = lines[0]?.indent ?? 0;
  return parseBlock(rootIndent);
}
