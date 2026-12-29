export { createS3DataProvider, S3ReadOnlyError, S3RequestError } from './s3-data-provider.js';
export type {
  FetchInit,
  FetchLike,
  FetchResponse,
  S3BodyOmittedReason,
  S3DataProviderOptions,
  S3ObjectKind,
  S3ObjectRecord,
} from './s3-data-provider.js';
export {
  AwsClient,
  AwsV4Signer,
  awsUriEncode,
  canonicalQueryString,
  createAwsFetchClient,
  encodeObjectKey,
  signAwsV4,
} from './sigv4.js';
export type {
  AwsFetchClientOptions,
  AwsV4ExtraHeaders,
  AwsV4SignedRequest,
  AwsV4SignInput,
} from './sigv4.js';
export {
  parseCompleteMultipartUploadResult,
  parseCopyObjectResult,
  parseDeleteResult,
  parseInitiateMultipartUploadResult,
  parseListBucketResult,
  parseS3Error,
} from './xml.js';
export type {
  CompleteMultipartUploadResult,
  CopyObjectResult,
  DeletedObjectEntry,
  DeleteObjectErrorEntry,
  DeleteResult,
  InitiateMultipartUploadResult,
  ListBucketPage,
  ListedObject,
  S3ErrorBody,
} from './xml.js';
