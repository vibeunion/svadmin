import { parse } from 'yaml';

/**
 * 基于 `yaml` 标准规范解析器（开启 `merge: true` 支持 YAML 1.1 `<<` 合并键）解析 OpenAPI 3.x / Swagger 与配置文档。
 * 完整支持锚点 `&id`、别名 `*id`、合并键 `<<: *base` / `<<: [*a, *b]`、保留 `#` 与空行的块标量（`|`、`|-`、`|+`、`>`、`>-`、`>+`）、
 * 流式对象/数组以及双引号 `\n` / `\uXXXX` Unicode 转义序列。
 */
export function parseYamlLite(source: string): unknown {
  const trimmed = source.trim();
  if (!trimmed) return {};
  const parsed: unknown = parse(source, { merge: true });
  if (parsed === null && !/(?:^|\s)(?:null|~)(?:\s|$)/u.test(trimmed)) {
    return {};
  }
  return parsed;
}
