import { XMLParser } from 'fast-xml-parser';

export interface ListedObject {
  key: string;
  size: number;
  lastModified: string | null;
  etag: string | null;
  storageClass: string | null;
}

export interface ListBucketPage {
  objects: ListedObject[];
  prefixes: string[];
  isTruncated: boolean;
  nextContinuationToken: string | null;
}

export interface S3ErrorBody {
  code: string | null;
  message: string | null;
}

export interface CopyObjectResult {
  etag: string | null;
  lastModified: string | null;
}

export interface InitiateMultipartUploadResult {
  bucket: string | null;
  key: string | null;
  uploadId: string | null;
}

export interface CompleteMultipartUploadResult {
  location: string | null;
  bucket: string | null;
  key: string | null;
  etag: string | null;
}

export interface DeletedObjectEntry {
  key: string;
  versionId: string | null;
  deleteMarker: boolean;
  deleteMarkerVersionId: string | null;
}

export interface DeleteObjectErrorEntry {
  key: string | null;
  versionId: string | null;
  code: string | null;
  message: string | null;
}

export interface DeleteResult {
  deleted: DeletedObjectEntry[];
  errors: DeleteObjectErrorEntry[];
}

const ARRAY_TAG_NAMES = new Set(['Contents', 'CommonPrefixes', 'Deleted']);

/**
 * 使用 `fast-xml-parser` 单遍解析 XML 并解码字符实体（`htmlEntities: true`），
 * 彻底消除手写正则与二次反转义导致 `&#x26;lt;` 被错误还原为 `<`（而非 `&lt;`）的漏洞。
 */
const s3XmlParser = new XMLParser({
  htmlEntities: true,
  removeNSPrefix: true,
  parseTagValue: false,
  trimValues: false,
  ignoreAttributes: true,
  isArray: (tagName, jPath) => {
    if (ARRAY_TAG_NAMES.has(tagName)) return true;
    if (tagName === 'Error' && jPath === 'DeleteResult.Error') return true;
    return false;
  },
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseXmlDocument(xml: string): Record<string, unknown> {
  if (typeof xml !== 'string' || xml.trim().length === 0) {
    return {};
  }
  try {
    const parsed: unknown = s3XmlParser.parse(xml);
    return isRecord(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function asRecordArray(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) {
    return value.filter(isRecord);
  }
  if (isRecord(value)) {
    return [value];
  }
  return [];
}

/** 读取需要保留首尾空格的原始字段（如对象 Key、Prefix）。 */
function readExactText(node: Record<string, unknown>, field: string): string | null {
  const raw = node[field];
  if (typeof raw === 'string') return raw;
  if (isRecord(raw) && typeof raw['#text'] === 'string') return raw['#text'];
  return null;
}

/** 读取结构性元数据字段并去除首尾空白（如 ETag、Size、Code、LastModified）。 */
function readTrimmedText(node: Record<string, unknown>, field: string): string | null {
  const raw = readExactText(node, field);
  if (raw === null) return null;
  return raw.trim();
}

function readNonEmptyTrimmedText(node: Record<string, unknown>, field: string): string | null {
  const trimmed = readTrimmedText(node, field);
  return trimmed !== null && trimmed.length > 0 ? trimmed : null;
}

function decodeListedText(value: string, urlEncoded: boolean): string {
  if (!urlEncoded) return value;
  try {
    return decodeURIComponent(value);
  } catch {
    throw new Error('@svadmin/s3 could not decode an object key from the S3 listing');
  }
}

function stripEtag(value: string | null): string | null {
  if (value === null) return null;
  const unquoted = value.startsWith('W/') ? value.slice(2) : value;
  if (unquoted.startsWith('"') && unquoted.endsWith('"') && unquoted.length >= 2) {
    return unquoted.slice(1, -1);
  }
  return unquoted;
}

export function parseListBucketResult(xml: string): ListBucketPage {
  const doc = parseXmlDocument(xml);
  const root = isRecord(doc['ListBucketResult']) ? doc['ListBucketResult'] : doc;
  const urlEncoded = readTrimmedText(root, 'EncodingType')?.toLowerCase() === 'url';

  const objects: ListedObject[] = [];
  for (const item of asRecordArray(root['Contents'])) {
    const rawKey = readExactText(item, 'Key');
    if (rawKey === null) continue;
    const sizeText = readTrimmedText(item, 'Size');
    const size = Number(sizeText ?? '0');
    objects.push({
      key: decodeListedText(rawKey, urlEncoded),
      size: Number.isFinite(size) ? size : 0,
      lastModified: readNonEmptyTrimmedText(item, 'LastModified'),
      etag: stripEtag(readNonEmptyTrimmedText(item, 'ETag')),
      storageClass: readNonEmptyTrimmedText(item, 'StorageClass'),
    });
  }

  const prefixes: string[] = [];
  for (const item of asRecordArray(root['CommonPrefixes'])) {
    const rawPrefix = readExactText(item, 'Prefix');
    if (rawPrefix !== null) {
      prefixes.push(decodeListedText(rawPrefix, urlEncoded));
    }
  }

  const rawToken = readExactText(root, 'NextContinuationToken');
  const trimmedToken = rawToken !== null && rawToken.trim().length > 0 ? rawToken.trim() : null;
  return {
    objects,
    prefixes,
    isTruncated: readTrimmedText(root, 'IsTruncated')?.toLowerCase() === 'true',
    nextContinuationToken: trimmedToken === null ? null : decodeListedText(trimmedToken, urlEncoded),
  };
}

export function parseS3Error(xml: string): S3ErrorBody {
  const doc = parseXmlDocument(xml);
  const errorResponse = isRecord(doc['ErrorResponse']) ? doc['ErrorResponse'] : null;
  const root = isRecord(doc['Error'])
    ? doc['Error']
    : errorResponse && isRecord(errorResponse['Error'])
      ? errorResponse['Error']
      : doc;

  const code = readNonEmptyTrimmedText(root, 'Code');
  const rawMessage = readTrimmedText(root, 'Message');
  return {
    code,
    message: rawMessage !== null && rawMessage.length > 0 ? rawMessage : null,
  };
}

/** 解析 S3 `CopyObjectResult`（或 `CopyPartResult`）XML 响应。 */
export function parseCopyObjectResult(xml: string): CopyObjectResult {
  const doc = parseXmlDocument(xml);
  const root = isRecord(doc['CopyObjectResult'])
    ? doc['CopyObjectResult']
    : isRecord(doc['CopyPartResult'])
      ? doc['CopyPartResult']
      : doc;
  return {
    etag: stripEtag(readNonEmptyTrimmedText(root, 'ETag')),
    lastModified: readNonEmptyTrimmedText(root, 'LastModified'),
  };
}

/** 解析 S3 `InitiateMultipartUploadResult` XML 响应。 */
export function parseInitiateMultipartUploadResult(xml: string): InitiateMultipartUploadResult {
  const doc = parseXmlDocument(xml);
  const root = isRecord(doc['InitiateMultipartUploadResult'])
    ? doc['InitiateMultipartUploadResult']
    : doc;
  return {
    bucket: readNonEmptyTrimmedText(root, 'Bucket'),
    key: readExactText(root, 'Key'),
    uploadId: readNonEmptyTrimmedText(root, 'UploadId'),
  };
}

/** 解析 S3 `CompleteMultipartUploadResult` XML 响应。 */
export function parseCompleteMultipartUploadResult(xml: string): CompleteMultipartUploadResult {
  const doc = parseXmlDocument(xml);
  const root = isRecord(doc['CompleteMultipartUploadResult'])
    ? doc['CompleteMultipartUploadResult']
    : doc;
  const urlEncoded = readTrimmedText(root, 'EncodingType')?.toLowerCase() === 'url';
  const rawKey = readExactText(root, 'Key');
  return {
    location: readNonEmptyTrimmedText(root, 'Location'),
    bucket: readNonEmptyTrimmedText(root, 'Bucket'),
    key: rawKey === null ? null : decodeListedText(rawKey, urlEncoded),
    etag: stripEtag(readNonEmptyTrimmedText(root, 'ETag')),
  };
}

/** 解析 S3 `DeleteResult` 批量删除 XML 响应（兼容单元素与多元素 `<Deleted>` / `<Error>` 列表）。 */
export function parseDeleteResult(xml: string): DeleteResult {
  const doc = parseXmlDocument(xml);
  const root = isRecord(doc['DeleteResult']) ? doc['DeleteResult'] : doc;
  const urlEncoded = readTrimmedText(root, 'EncodingType')?.toLowerCase() === 'url';

  const deleted: DeletedObjectEntry[] = [];
  for (const item of asRecordArray(root['Deleted'])) {
    const rawKey = readExactText(item, 'Key');
    if (rawKey === null) continue;
    deleted.push({
      key: decodeListedText(rawKey, urlEncoded),
      versionId: readNonEmptyTrimmedText(item, 'VersionId'),
      deleteMarker: readTrimmedText(item, 'DeleteMarker')?.toLowerCase() === 'true',
      deleteMarkerVersionId: readNonEmptyTrimmedText(item, 'DeleteMarkerVersionId'),
    });
  }

  const errors: DeleteObjectErrorEntry[] = [];
  for (const item of asRecordArray(root['Error'])) {
    const rawKey = readExactText(item, 'Key');
    errors.push({
      key: rawKey === null ? null : decodeListedText(rawKey, urlEncoded),
      versionId: readNonEmptyTrimmedText(item, 'VersionId'),
      code: readNonEmptyTrimmedText(item, 'Code'),
      message: readNonEmptyTrimmedText(item, 'Message'),
    });
  }

  return { deleted, errors };
}
