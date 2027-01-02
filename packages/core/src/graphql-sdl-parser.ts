/**
 * 零依赖纯 TypeScript GraphQL SDL 词法分析与递归下降解析器。
 *
 * 替代 `graphql` 运行时依赖，完整处理 `"""..."""` 文档块字符串（含内部 `{}` / `#` 与 `\"""` 转义）、
 * 单行字符串转义、注释、指令、接口实现、`extend` 扩展与自定义 `schema` 根类型。
 */
import type {
  GraphQLFieldDescriptor,
  GraphQLInputValueDescriptor,
  GraphQLSchemaBody,
  GraphQLTypeDescriptor,
  GraphQLTypeRef,
} from './inferencer-graphql';

type TokenKind = 'NAME' | 'STRING' | 'NUMBER' | 'PUNCT' | 'EOF';

interface Token {
  readonly kind: TokenKind;
  readonly value: string;
}

type RawTypeRef =
  | { readonly kind: 'NON_NULL'; readonly ofType: RawTypeRef }
  | { readonly kind: 'LIST'; readonly ofType: RawTypeRef }
  | { readonly kind: 'NAMED'; readonly name: string };

interface RawField {
  readonly name: string;
  readonly description: string | null;
  readonly args: ReadonlyArray<{
    readonly name: string;
    readonly description: string | null;
    readonly type: RawTypeRef;
  }>;
  readonly type: RawTypeRef;
  readonly isDeprecated: boolean;
}

const SINGLE_PUNCTUATORS = new Set(['!', '(', ')', ':', '=', '@', '[', ']', '{', '|', '}', '&']);

function isNameStart(code: number): boolean {
  return (code >= 0x41 && code <= 0x5a)
    || (code >= 0x61 && code <= 0x7a)
    || code === 0x5f;
}

function isNameContinue(code: number): boolean {
  return isNameStart(code) || (code >= 0x30 && code <= 0x39);
}

function isDigit(code: number): boolean {
  return code >= 0x30 && code <= 0x39;
}

function dedentBlockString(raw: string): string {
  const lines = raw.split(/\r\n|[\n\r]/u);
  let commonIndent = Number.POSITIVE_INFINITY;
  for (let i = 1; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    let indent = 0;
    while (indent < line.length && (line[indent] === ' ' || line[indent] === '\t')) {
      indent += 1;
    }
    if (indent < line.length && indent < commonIndent) {
      commonIndent = indent;
    }
  }
  if (Number.isFinite(commonIndent) && commonIndent > 0) {
    for (let i = 1; i < lines.length; i += 1) {
      const line = lines[i] ?? '';
      lines[i] = line.length >= commonIndent ? line.slice(commonIndent) : '';
    }
  }
  while (lines.length > 0 && (lines[0] ?? '').trim() === '') lines.shift();
  while (lines.length > 0 && (lines[lines.length - 1] ?? '').trim() === '') lines.pop();
  return lines.join('\n');
}

function readBlockString(source: string, start: number): { value: string; next: number } {
  let i = start + 3;
  let value = '';
  const n = source.length;
  while (i < n) {
    if (source[i] === '\\' && source.startsWith('"""', i + 1)) {
      value += '"""';
      i += 4;
      continue;
    }
    if (source.startsWith('"""', i)) {
      return { value: dedentBlockString(value), next: i + 3 };
    }
    value += source[i] ?? '';
    i += 1;
  }
  throw new SyntaxError('Unterminated SDL block string');
}

function readString(source: string, start: number): { value: string; next: number } {
  let i = start + 1;
  let value = '';
  const n = source.length;
  while (i < n) {
    const ch = source[i] ?? '';
    if (ch === '"') {
      return { value, next: i + 1 };
    }
    if (ch === '\n' || ch === '\r') {
      throw new SyntaxError('Unterminated SDL string literal');
    }
    if (ch === '\\') {
      const esc = source[i + 1];
      if (esc === undefined) throw new SyntaxError('Unterminated escape sequence');
      switch (esc) {
        case '"': value += '"'; i += 2; break;
        case '\\': value += '\\'; i += 2; break;
        case '/': value += '/'; i += 2; break;
        case 'b': value += '\b'; i += 2; break;
        case 'f': value += '\f'; i += 2; break;
        case 'n': value += '\n'; i += 2; break;
        case 'r': value += '\r'; i += 2; break;
        case 't': value += '\t'; i += 2; break;
        case 'u': {
          if (source[i + 2] === '{') {
            const closeIdx = source.indexOf('}', i + 3);
            if (closeIdx < 0) throw new SyntaxError('Unterminated unicode escape');
            const hex = source.slice(i + 3, closeIdx);
            if (!/^[0-9a-fA-F]{1,6}$/u.test(hex)) {
              throw new SyntaxError('Invalid unicode escape');
            }
            const code = Number.parseInt(hex, 16);
            if (code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) {
              throw new SyntaxError('Invalid unicode escape');
            }
            value += String.fromCodePoint(code);
            i = closeIdx + 1;
          } else {
            const hex = source.slice(i + 2, i + 6);
            if (!/^[0-9a-fA-F]{4}$/u.test(hex)) {
              throw new SyntaxError('Invalid unicode escape');
            }
            value += String.fromCharCode(Number.parseInt(hex, 16));
            i += 6;
          }
          break;
        }
        default:
          throw new SyntaxError(`Invalid escape sequence \\${esc}`);
      }
      continue;
    }
    value += ch;
    i += 1;
  }
  throw new SyntaxError('Unterminated SDL string literal');
}

function readNumber(source: string, start: number): { value: string; next: number } {
  let i = start;
  const n = source.length;
  if (source[i] === '-') i += 1;
  if (i >= n || !isDigit(source.charCodeAt(i))) {
    throw new SyntaxError('Invalid SDL number literal');
  }
  if (source[i] === '0') {
    i += 1;
  } else {
    while (i < n && isDigit(source.charCodeAt(i))) i += 1;
  }
  if (source[i] === '.') {
    i += 1;
    if (i >= n || !isDigit(source.charCodeAt(i))) {
      throw new SyntaxError('Invalid SDL float literal');
    }
    while (i < n && isDigit(source.charCodeAt(i))) i += 1;
  }
  if (source[i] === 'e' || source[i] === 'E') {
    i += 1;
    if (source[i] === '+' || source[i] === '-') i += 1;
    if (i >= n || !isDigit(source.charCodeAt(i))) {
      throw new SyntaxError('Invalid SDL exponent literal');
    }
    while (i < n && isDigit(source.charCodeAt(i))) i += 1;
  }
  if (i < n && (isNameStart(source.charCodeAt(i)) || source[i] === '.')) {
    throw new SyntaxError('Invalid SDL number literal');
  }
  return { value: source.slice(start, i), next: i };
}

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const n = source.length;

  while (i < n) {
    const ch = source[i] ?? '';
    const code = source.charCodeAt(i);

    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n' || ch === ',' || ch === '\uFEFF') {
      i += 1;
      continue;
    }
    if (ch === '#') {
      while (i < n && source[i] !== '\n' && source[i] !== '\r') i += 1;
      continue;
    }
    if (ch === '.' && source.startsWith('...', i)) {
      tokens.push({ kind: 'PUNCT', value: '...' });
      i += 3;
      continue;
    }
    if (SINGLE_PUNCTUATORS.has(ch)) {
      tokens.push({ kind: 'PUNCT', value: ch });
      i += 1;
      continue;
    }
    if (ch === '"') {
      const result = source.startsWith('"""', i)
        ? readBlockString(source, i)
        : readString(source, i);
      tokens.push({ kind: 'STRING', value: result.value });
      i = result.next;
      continue;
    }
    if (isNameStart(code)) {
      const start = i;
      i += 1;
      while (i < n && isNameContinue(source.charCodeAt(i))) i += 1;
      tokens.push({ kind: 'NAME', value: source.slice(start, i) });
      continue;
    }
    if (ch === '-' || isDigit(code)) {
      const result = readNumber(source, i);
      tokens.push({ kind: 'NUMBER', value: result.value });
      i = result.next;
      continue;
    }
    throw new SyntaxError(`Unexpected character ${JSON.stringify(ch)} in SDL`);
  }

  tokens.push({ kind: 'EOF', value: '' });
  return tokens;
}

class SdlParser {
  readonly #tokens: readonly Token[];
  #pos = 0;

  constructor(tokens: readonly Token[]) {
    this.#tokens = tokens;
  }

  peek(offset = 0): Token {
    return this.#tokens[this.#pos + offset] ?? { kind: 'EOF', value: '' };
  }

  next(): Token {
    const token = this.peek();
    this.#pos += 1;
    return token;
  }

  isPunct(value: string): boolean {
    const tok = this.peek();
    return tok.kind === 'PUNCT' && tok.value === value;
  }

  isKeyword(value: string): boolean {
    const tok = this.peek();
    return tok.kind === 'NAME' && tok.value === value;
  }

  expectPunct(value: string): void {
    const tok = this.next();
    if (tok.kind !== 'PUNCT' || tok.value !== value) {
      throw new SyntaxError(`Expected punctuator "${value}", got "${tok.value}"`);
    }
  }

  expectName(): string {
    const tok = this.next();
    if (tok.kind !== 'NAME') {
      throw new SyntaxError(`Expected name, got "${tok.value}"`);
    }
    return tok.value;
  }

  readOptionalDescription(): string | null {
    if (this.peek().kind === 'STRING') {
      return this.next().value;
    }
    return null;
  }

  parseTypeRef(): RawTypeRef {
    let type: RawTypeRef;
    if (this.isPunct('[')) {
      this.next();
      const inner = this.parseTypeRef();
      this.expectPunct(']');
      type = { kind: 'LIST', ofType: inner };
    } else {
      type = { kind: 'NAMED', name: this.expectName() };
    }
    if (this.isPunct('!')) {
      this.next();
      return { kind: 'NON_NULL', ofType: type };
    }
    return type;
  }

  skipValueLiteral(): void {
    const tok = this.peek();
    if (tok.kind === 'PUNCT' && tok.value === '[') {
      this.next();
      while (!this.isPunct(']')) {
        if (this.peek().kind === 'EOF') throw new SyntaxError('Unterminated list literal');
        this.skipValueLiteral();
      }
      this.next();
      return;
    }
    if (tok.kind === 'PUNCT' && tok.value === '{') {
      this.next();
      while (!this.isPunct('}')) {
        if (this.peek().kind === 'EOF') throw new SyntaxError('Unterminated object literal');
        this.expectName();
        this.expectPunct(':');
        this.skipValueLiteral();
      }
      this.next();
      return;
    }
    if (tok.kind === 'STRING' || tok.kind === 'NUMBER' || tok.kind === 'NAME') {
      this.next();
      return;
    }
    throw new SyntaxError(`Unexpected value token "${tok.value}"`);
  }

  parseDirectives(): string[] {
    const names: string[] = [];
    while (this.isPunct('@')) {
      this.next();
      names.push(this.expectName());
      if (this.isPunct('(')) {
        this.next();
        while (!this.isPunct(')')) {
          if (this.peek().kind === 'EOF') throw new SyntaxError('Unterminated directive arguments');
          this.expectName();
          this.expectPunct(':');
          this.skipValueLiteral();
        }
        this.next();
      }
    }
    return names;
  }

  parseArgumentsDef(): RawField['args'] {
    if (!this.isPunct('(')) return [];
    const args: Array<{ name: string; description: string | null; type: RawTypeRef }> = [];
    this.next();
    while (!this.isPunct(')')) {
      if (this.peek().kind === 'EOF') throw new SyntaxError('Unterminated arguments definition');
      const description = this.readOptionalDescription();
      const name = this.expectName();
      this.expectPunct(':');
      const type = this.parseTypeRef();
      if (this.isPunct('=')) {
        this.next();
        this.skipValueLiteral();
      }
      this.parseDirectives();
      args.push({ name, description, type });
    }
    this.next();
    return args;
  }

  parseImplementsInterfaces(): string[] {
    if (!this.isKeyword('implements')) return [];
    this.next();
    if (this.isPunct('&')) this.next();
    const interfaces = [this.expectName()];
    while (this.isPunct('&') || (this.peek().kind === 'NAME' && !this.isKeyword('implements'))) {
      const sawAmp = this.isPunct('&');
      if (sawAmp) {
        this.next();
      }
      // 仅在未出现 `&` 时允许旧式列表在下一个顶层定义关键字前结束；悬挂 `&` 后紧跟顶层关键字应视为语法错误
      const nextTok = this.peek();
      if (nextTok.kind === 'NAME' && isTopLevelKeyword(nextTok.value)) {
        if (sawAmp) {
          throw new SyntaxError('Expected interface name after &');
        }
        break;
      }
      interfaces.push(this.expectName());
    }
    return interfaces;
  }

  parseFieldsBlock(): RawField[] {
    if (!this.isPunct('{')) return [];
    const fields: RawField[] = [];
    this.next();
    while (!this.isPunct('}')) {
      if (this.peek().kind === 'EOF') throw new SyntaxError('Unterminated fields block');
      const description = this.readOptionalDescription();
      const name = this.expectName();
      const args = this.parseArgumentsDef();
      this.expectPunct(':');
      const type = this.parseTypeRef();
      const directives = this.parseDirectives();
      fields.push({
        name,
        description,
        args,
        type,
        isDeprecated: directives.includes('deprecated'),
      });
    }
    this.next();
    return fields;
  }

  parseInputFieldsBlock(): void {
    if (!this.isPunct('{')) return;
    this.next();
    while (!this.isPunct('}')) {
      if (this.peek().kind === 'EOF') throw new SyntaxError('Unterminated input block');
      this.readOptionalDescription();
      this.expectName();
      this.expectPunct(':');
      this.parseTypeRef();
      if (this.isPunct('=')) {
        this.next();
        this.skipValueLiteral();
      }
      this.parseDirectives();
    }
    this.next();
  }

  parseEnumValuesBlock(): Array<{ name: string; description: string | null }> {
    if (!this.isPunct('{')) return [];
    const values: Array<{ name: string; description: string | null }> = [];
    this.next();
    while (!this.isPunct('}')) {
      if (this.peek().kind === 'EOF') throw new SyntaxError('Unterminated enum block');
      const description = this.readOptionalDescription();
      const name = this.expectName();
      this.parseDirectives();
      values.push({ name, description });
    }
    this.next();
    return values;
  }
}

function isTopLevelKeyword(word: string): boolean {
  return word === 'schema'
    || word === 'type'
    || word === 'interface'
    || word === 'enum'
    || word === 'union'
    || word === 'input'
    || word === 'scalar'
    || word === 'directive'
    || word === 'extend';
}

function resolveRawTypeRef(
  raw: RawTypeRef,
  kindByTypeName: ReadonlyMap<string, GraphQLTypeRef['kind']>,
): GraphQLTypeRef {
  if (raw.kind === 'NON_NULL') {
    return {
      kind: 'NON_NULL',
      ofType: resolveRawTypeRef(raw.ofType, kindByTypeName),
    };
  }
  if (raw.kind === 'LIST') {
    return {
      kind: 'LIST',
      ofType: resolveRawTypeRef(raw.ofType, kindByTypeName),
    };
  }
  return {
    kind: kindByTypeName.get(raw.name) ?? 'SCALAR',
    name: raw.name,
  };
}

function emptySchemaBody(): GraphQLSchemaBody {
  return {
    queryType: { name: 'Query' },
    mutationType: { name: 'Mutation' },
    subscriptionType: { name: 'Subscription' },
    types: [],
  };
}

/**
 * 使用零依赖词法分析与递归下降解析器解析 GraphQL SDL 字符串。
 * 无效 SDL 会安全降级为空 schema（与原有 `graphql.parse` 异常处理契约一致）。
 */
export function parseGraphQLSDL(sdl: string): GraphQLSchemaBody {
  if (!sdl.trim()) {
    return emptySchemaBody();
  }

  let parser: SdlParser;
  try {
    parser = new SdlParser(tokenize(sdl));
  } catch {
    return emptySchemaBody();
  }

  let queryTypeName = 'Query';
  let mutationTypeName = 'Mutation';
  let subscriptionTypeName = 'Subscription';

  const kindByTypeName = new Map<string, GraphQLTypeRef['kind']>();
  const enumMap = new Map<string, { description: string | null; values: Array<{ name: string; description: string | null }> }>();
  const objectMap = new Map<string, { description: string | null; interfaces: string[]; fields: RawField[] }>();

  try {
    while (parser.peek().kind !== 'EOF') {
      const description = parser.readOptionalDescription();
      const isExtension = parser.isKeyword('extend');
      if (isExtension) {
        if (description !== null) {
          throw new SyntaxError('Extensions cannot carry a leading description');
        }
        parser.next();
      }

      const keyword = parser.expectName();
      switch (keyword) {
        case 'schema': {
          parser.parseDirectives();
          if (parser.isPunct('{')) {
            parser.next();
            while (!parser.isPunct('}')) {
              if (parser.peek().kind === 'EOF') throw new SyntaxError('Unterminated schema block');
              const op = parser.expectName();
              parser.expectPunct(':');
              const rootName = parser.expectName();
              if (op === 'query') queryTypeName = rootName;
              else if (op === 'mutation') mutationTypeName = rootName;
              else if (op === 'subscription') subscriptionTypeName = rootName;
            }
            parser.next();
          }
          break;
        }
        case 'type': {
          const name = parser.expectName();
          kindByTypeName.set(name, 'OBJECT');
          const interfaces = parser.parseImplementsInterfaces();
          parser.parseDirectives();
          const fields = parser.parseFieldsBlock();
          const existing = objectMap.get(name) ?? { description: null, interfaces: [], fields: [] };
          if (!isExtension && description !== null) {
            existing.description = description;
          }
          for (const iface of interfaces) {
            if (!existing.interfaces.includes(iface)) existing.interfaces.push(iface);
          }
          for (const nextField of fields) {
            const idx = existing.fields.findIndex((f) => f.name === nextField.name);
            if (idx >= 0) existing.fields[idx] = nextField;
            else existing.fields.push(nextField);
          }
          objectMap.set(name, existing);
          break;
        }
        case 'enum': {
          const name = parser.expectName();
          kindByTypeName.set(name, 'ENUM');
          parser.parseDirectives();
          const values = parser.parseEnumValuesBlock();
          const existing = enumMap.get(name) ?? { description: null, values: [] };
          if (!isExtension && description !== null) {
            existing.description = description;
          }
          for (const val of values) {
            if (!existing.values.some((v) => v.name === val.name)) {
              existing.values.push(val);
            }
          }
          enumMap.set(name, existing);
          break;
        }
        case 'interface': {
          const name = parser.expectName();
          kindByTypeName.set(name, 'INTERFACE');
          parser.parseImplementsInterfaces();
          parser.parseDirectives();
          parser.parseFieldsBlock();
          break;
        }
        case 'union': {
          const name = parser.expectName();
          kindByTypeName.set(name, 'UNION');
          parser.parseDirectives();
          if (parser.isPunct('=')) {
            parser.next();
            if (parser.isPunct('|')) parser.next();
            parser.expectName();
            while (parser.isPunct('|')) {
              parser.next();
              parser.expectName();
            }
          }
          break;
        }
        case 'input': {
          const name = parser.expectName();
          kindByTypeName.set(name, 'INPUT_OBJECT');
          parser.parseDirectives();
          parser.parseInputFieldsBlock();
          break;
        }
        case 'scalar': {
          const name = parser.expectName();
          kindByTypeName.set(name, 'SCALAR');
          parser.parseDirectives();
          break;
        }
        case 'directive': {
          if (isExtension) throw new SyntaxError('Cannot extend directive');
          parser.expectPunct('@');
          parser.expectName();
          parser.parseArgumentsDef();
          if (parser.isKeyword('repeatable')) parser.next();
          if (!parser.isKeyword('on')) throw new SyntaxError('Expected "on" in directive definition');
          parser.next();
          if (parser.isPunct('|')) parser.next();
          parser.expectName();
          while (parser.isPunct('|')) {
            parser.next();
            parser.expectName();
          }
          break;
        }
        default:
          throw new SyntaxError(`Unsupported SDL definition "${keyword}"`);
      }
    }
  } catch {
    return emptySchemaBody();
  }

  const types: GraphQLTypeDescriptor[] = [];
  for (const [name, entry] of enumMap) {
    types.push({
      kind: 'ENUM',
      name,
      description: entry.description,
      enumValues: entry.values,
    });
  }
  for (const [name, entry] of objectMap) {
    const resolvedFields: GraphQLFieldDescriptor[] = entry.fields.map((field) => {
      const args: GraphQLInputValueDescriptor[] = field.args.map((arg) => ({
        name: arg.name,
        description: arg.description,
        type: resolveRawTypeRef(arg.type, kindByTypeName),
      }));
      return {
        name: field.name,
        description: field.description,
        args,
        type: resolveRawTypeRef(field.type, kindByTypeName),
        isDeprecated: field.isDeprecated,
      };
    });
    types.push({
      kind: 'OBJECT',
      name,
      description: entry.description,
      interfaces: entry.interfaces.map((iface) => ({ kind: 'INTERFACE', name: iface })),
      fields: resolvedFields,
    });
  }

  return {
    queryType: { name: queryTypeName },
    mutationType: { name: mutationTypeName },
    subscriptionType: { name: subscriptionTypeName },
    types,
  };
}
