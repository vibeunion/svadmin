/**
 * Lightweight zero-dependency YAML subset parser tailored for OpenAPI 3.x / Swagger specs.
 * Supports nested block mappings, block sequences (`- item`), inline objects/arrays, scalars,
 * quoted strings, numbers, booleans, null, comments, anchors (`&id`), aliases (`*id`),
 * merge keys (`<<: *base` / `<<: [*a, *b]`), and block scalars (`|`, `|-`, `|+`, `>`, `>-`, `>+`).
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

function extractLeadingAnchor(raw: string): { anchor?: string; value: string } {
  const match = /^&([A-Za-z0-9_-]+)(?:\s+(.*))?$/.exec(raw.trim());
  if (!match) return { value: raw };
  return { anchor: match[1] ?? '', value: (match[2] ?? '').trim() };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function cloneValue<T>(value: T): T {
  if (Array.isArray(value)) return value.map(cloneValue) as T;
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = cloneValue(v);
    return out as T;
  }
  return value;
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
        const key = String(parseScalar(rawKey, new Map()));
        return { key, rest: text.slice(i + 1).trim() };
      }
    }
  }
  return null;
}

function parseScalar(raw: string, anchors: Map<string, unknown>): unknown {
  const { anchor, value } = extractLeadingAnchor(raw);
  const s = value.trim();

  const finish = (resolved: unknown): unknown => {
    if (anchor) anchors.set(anchor, resolved);
    return resolved;
  };

  if (s.startsWith('*') && s.length > 1) {
    const aliasName = s.slice(1).trim();
    const target = anchors.get(aliasName);
    return finish(target !== undefined ? cloneValue(target) : null);
  }
  if (!s || s === 'null' || s === '~') return finish(null);
  if (s === 'true') return finish(true);
  if (s === 'false') return finish(false);
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    const inner = s.slice(1, -1);
    return finish(s.startsWith('"') ? inner.replace(/\\"/g, '"').replace(/\\\\/g, '\\') : inner.replace(/''/g, "'"));
  }
  if (s.startsWith('[') && s.endsWith(']')) {
    const body = s.slice(1, -1).trim();
    return finish(body ? splitInlineTopLevel(body).map((part) => parseScalar(part, anchors)) : []);
  }
  if (s.startsWith('{') && s.endsWith('}')) {
    const body = s.slice(1, -1).trim();
    const obj: Record<string, unknown> = {};
    if (!body) return finish(obj);
    for (const pair of splitInlineTopLevel(body)) {
      const kv = splitKeyValue(pair);
      if (kv) {
        const val = parseScalar(kv.rest, anchors);
        if (kv.key === '<<') applyMerge(obj, val);
        else obj[kv.key] = val;
      }
    }
    return finish(obj);
  }
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(s)) {
    return finish(Number(s));
  }
  return finish(s);
}

function applyMerge(target: Record<string, unknown>, source: unknown): void {
  const candidates = Array.isArray(source) ? source : [source];
  for (const item of candidates) {
    if (!isPlainObject(item)) continue;
    for (const [k, v] of Object.entries(item)) {
      if (!(k in target)) {
        target[k] = cloneValue(v);
      }
    }
  }
}

function isBlockScalarHeader(rest: string): { folded: boolean; chomp: 'clip' | 'strip' | 'keep' } | null {
  const match = /^([|>])([+-]?)$/.exec(rest.trim());
  if (!match) return null;
  const chompChar = match[2];
  return {
    folded: match[1] === '>',
    chomp: chompChar === '-' ? 'strip' : chompChar === '+' ? 'keep' : 'clip',
  };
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
  const anchors = new Map<string, unknown>();

  function parseBlock(minIndent: number): unknown {
    const first = lines[cursor];
    if (!first || first.indent < minIndent) return null;
    if (first.text === '-' || first.text.startsWith('- ')) {
      return parseSequence(first.indent);
    }
    return parseMapping(first.indent);
  }

  function readBlockScalar(baseMinIndent: number, spec: { folded: boolean; chomp: 'clip' | 'strip' | 'keep' }): string {
    const blockLines: string[] = [];
    const base = lines[cursor]?.indent ?? baseMinIndent;
    while (cursor < lines.length) {
      const nextLine = lines[cursor];
      if (!nextLine || nextLine.indent < base) break;
      blockLines.push(nextLine.text);
      cursor += 1;
    }
    const joined = blockLines.join(spec.folded ? ' ' : '\n');
    if (spec.chomp === 'strip') return joined;
    if (spec.chomp === 'keep') return `${joined}\n`;
    return joined;
  }

  function parseRhsValue(rest: string, currentIndent: number): unknown {
    const { anchor, value } = extractLeadingAnchor(rest);
    const blockSpec = isBlockScalarHeader(value);
    if (blockSpec) {
      const text = readBlockScalar(currentIndent + 2, blockSpec);
      if (anchor) anchors.set(anchor, text);
      return text;
    }
    if (value) {
      const parsed = parseScalar(rest, anchors);
      return parsed;
    }
    const next = lines[cursor];
    let resolved: unknown = {};
    if (next && (next.indent > currentIndent || (next.indent === currentIndent && (next.text === '-' || next.text.startsWith('- '))))) {
      resolved = parseBlock(next.indent);
    }
    if (anchor) anchors.set(anchor, resolved);
    return resolved;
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
        result.push(next && next.indent > seqIndent ? parseBlock(next.indent) : null);
        continue;
      }

      const inlineKv = splitKeyValue(afterDash);
      if (inlineKv) {
        const obj: Record<string, unknown> = {};
        const firstVal = parseRhsValue(inlineKv.rest, seqIndent + 1);
        if (inlineKv.key === '<<') applyMerge(obj, firstVal);
        else obj[inlineKv.key] = firstVal;

        const siblingIndent = seqIndent + 2;
        while (cursor < lines.length) {
          const subLine = lines[cursor];
          if (!subLine || subLine.indent < siblingIndent || subLine.text.startsWith('- ') || subLine.indent !== siblingIndent) break;
          const kv = splitKeyValue(subLine.text);
          if (!kv) break;
          cursor += 1;
          const val = parseRhsValue(kv.rest, siblingIndent);
          if (kv.key === '<<') applyMerge(obj, val);
          else obj[kv.key] = val;
        }
        result.push(obj);
      } else {
        result.push(parseScalar(afterDash, anchors));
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
      const val = parseRhsValue(kv.rest, mapIndent);
      if (kv.key === '<<') applyMerge(obj, val);
      else obj[kv.key] = val;
    }
    return obj;
  }

  const rootIndent = lines[0]?.indent ?? 0;
  return parseBlock(rootIndent);
}
