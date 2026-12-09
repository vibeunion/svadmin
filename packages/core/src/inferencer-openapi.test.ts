import { requireValue } from '../test/assertions';
/**
 * Tests for OpenAPI → ResourceDefinition inference
 */

import { describe,test,expect } from 'bun:test';
import { extractOpenApiOperations, extractOpenApiSecuritySchemes, inferFromOpenAPI } from './inferencer-openapi';

const sampleOpenAPI={
  openapi: '3.0.0',
  info: { title: 'Blog API',version: '1.0.0' },
  paths: {
    '/api/posts': {
      get: { operationId: 'getPosts' },
      post: { operationId: 'createPost' },
    },
    '/api/posts/{id}': {
      get: { operationId: 'getPost' },
      put: { operationId: 'updatePost' },
      delete: { operationId: 'deletePost' },
    },
    '/api/users': {
      get: { operationId: 'getUsers' },
    },
  },
  components: {
    schemas: {
      Post: {
        type: 'object',
        required: ['title','content'],
        properties: {
          id: { type: 'integer' },
          title: { type: 'string' },
          content: { type: 'string',description: 'Post body content' },
          status: { type: 'string',enum: ['draft','published','archived'] },
          author_id: { type: 'integer' },
          email: { type: 'string',format: 'email' },
          created_at: { type: 'string',format: 'date-time' },
          tags: { type: 'array',items: { type: 'string' } },
          is_featured: { type: 'boolean' },
          views: { type: 'integer' },
          website: { type: 'string',format: 'uri' },
          meta: { type: 'object' },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          name: { type: 'string' },
          avatar: { type: 'string',format: 'uri' },
        },
      },
    },
  },
};

describe('inferFromOpenAPI',() => {
  test('parses both schemas',() => {
    const resources=inferFromOpenAPI(sampleOpenAPI);
    expect(resources.length).toBe(2);
  });

  test('resource name is pluralized and lowercase',() => {
    const resources=inferFromOpenAPI(sampleOpenAPI);
    const post=resources.find(r => r.name==='posts');
    expect(post).toBeDefined();
    expect(requireValue(post).label).toBe('Post');
  });

  test('detects required fields',() => {
    const resources=inferFromOpenAPI(sampleOpenAPI);
    const post=requireValue(resources.find(r => r.name==='posts'));
    const titleField=requireValue(post.fields.find(f => f.key==='title'));
    const viewsField=requireValue(post.fields.find(f => f.key==='views'));
    expect(titleField.required).toBe(true);
    expect(viewsField.required).toBeFalsy();
  });

  test('maps integer to number type',() => {
    const resources=inferFromOpenAPI(sampleOpenAPI);
    const post=requireValue(resources.find(r => r.name==='posts'));
    const viewsField=requireValue(post.fields.find(f => f.key==='views'));
    expect(viewsField.type).toBe('number');
  });

  test('maps boolean type',() => {
    const resources=inferFromOpenAPI(sampleOpenAPI);
    const post=requireValue(resources.find(r => r.name==='posts'));
    const field=requireValue(post.fields.find(f => f.key==='is_featured'));
    expect(field.type).toBe('boolean');
  });

  test('maps date-time format to date',() => {
    const resources=inferFromOpenAPI(sampleOpenAPI);
    const post=requireValue(resources.find(r => r.name==='posts'));
    const field=requireValue(post.fields.find(f => f.key==='created_at'));
    expect(field.type).toBe('date');
  });

  test('maps email format',() => {
    const resources=inferFromOpenAPI(sampleOpenAPI);
    const post=requireValue(resources.find(r => r.name==='posts'));
    const field=requireValue(post.fields.find(f => f.key==='email'));
    expect(field.type).toBe('email');
  });

  test('maps uri format to url',() => {
    const resources=inferFromOpenAPI(sampleOpenAPI);
    const post=requireValue(resources.find(r => r.name==='posts'));
    const field=requireValue(post.fields.find(f => f.key==='website'));
    expect(field.type).toBe('url');
  });

  test('maps enum to select with options',() => {
    const resources=inferFromOpenAPI(sampleOpenAPI);
    const post=requireValue(resources.find(r => r.name==='posts'));
    const field=requireValue(post.fields.find(f => f.key==='status'));
    expect(field.type).toBe('select');
    expect(requireValue(field.options).length).toBe(3);
    expect(requireValue(requireValue(field.options)[0]).value).toBe('draft');
  });

  test('maps array of strings to tags',() => {
    const resources=inferFromOpenAPI(sampleOpenAPI);
    const post=requireValue(resources.find(r => r.name==='posts'));
    const field=requireValue(post.fields.find(f => f.key==='tags'));
    expect(field.type).toBe('tags');
  });

  test('maps object to json',() => {
    const resources=inferFromOpenAPI(sampleOpenAPI);
    const post=requireValue(resources.find(r => r.name==='posts'));
    const field=requireValue(post.fields.find(f => f.key==='meta'));
    expect(field.type).toBe('json');
  });

  test('detects relation from _id suffix',() => {
    const resources=inferFromOpenAPI(sampleOpenAPI);
    const post=requireValue(resources.find(r => r.name==='posts'));
    const field=requireValue(post.fields.find(f => f.key==='author_id'));
    expect(field.type).toBe('relation');
    expect(field.resource).toBe('authors');
  });

  test('detects CRUD capabilities from paths',() => {
    const resources=inferFromOpenAPI(sampleOpenAPI);
    const post=requireValue(resources.find(r => r.name==='posts'));
    expect(post.canCreate).toBe(true);
    expect(post.canEdit).toBe(true);
    expect(post.canDelete).toBe(true);
    expect(post.canShow).toBe(true);
  });

  test('read-only resource has limited capabilities',() => {
    const resources=inferFromOpenAPI(sampleOpenAPI);
    const user=requireValue(resources.find(r => r.name==='users'));
    expect(user.canShow).toBe(true);
    expect(user.canCreate).toBe(false);
    expect(user.canDelete).toBe(false);
  });

  test('include filter works',() => {
    const resources=inferFromOpenAPI(sampleOpenAPI,{ include: ['Post'] });
    expect(resources.length).toBe(1);
    expect(requireValue(resources[0]).name).toBe('posts');
  });

  test('exclude filter works',() => {
    const resources=inferFromOpenAPI(sampleOpenAPI,{ exclude: ['User'] });
    expect(resources.length).toBe(1);
    expect(requireValue(resources[0]).name).toBe('posts');
  });

  test('content field is detected as textarea from key name hint',() => {
    const resources=inferFromOpenAPI(sampleOpenAPI);
    const post=requireValue(resources.find(r => r.name==='posts'));
    const field=requireValue(post.fields.find(f => f.key==='content'));
    expect(field.type).toBe('textarea');
    expect(field.showInList).toBe(false);
  });

  test('id field excluded from form',() => {
    const resources=inferFromOpenAPI(sampleOpenAPI);
    const post=requireValue(resources.find(r => r.name==='posts'));
    const idField=requireValue(post.fields.find(f => f.key==='id'));
    expect(idField.showInForm).toBe(false);
  });

  test('empty spec returns empty array',() => {
    const resources=inferFromOpenAPI({});
    expect(resources.length).toBe(0);
  });

  test('supports Swagger 2.0 definitions, allOf composition, oneOf/anyOf unions, and cyclic refs', () => {
    const swaggerSpec = {
      swagger: '2.0',
      paths: {
        '/api/invoices': { get: {}, post: {} },
      },
      definitions: {
        AuditStamped: {
          type: 'object',
          required: ['createdBy'],
          properties: {
            createdBy: { type: 'string' },
          },
        },
        Invoice: {
          allOf: [
            { $ref: '#/definitions/AuditStamped' },
            {
              type: 'object',
              required: ['code', 'total'],
              properties: {
                id: { type: 'string' },
                code: { type: 'string' },
                total: { type: 'number' },
                channel: { oneOf: [{ type: 'null' }, { type: 'string', enum: ['web', 'pos'] }] },
                parent: { $ref: '#/definitions/Invoice' },
              },
            },
          ],
        },
      },
    };
    const resources = inferFromOpenAPI(swaggerSpec);
    const invoice = requireValue(resources.find((r) => r.name === 'invoices'));
    expect(invoice.canCreate).toBe(true);
    expect(invoice.fields.find((f) => f.key === 'createdBy')?.required).toBe(true);
    expect(invoice.fields.find((f) => f.key === 'code')?.required).toBe(true);
    expect(invoice.fields.find((f) => f.key === 'channel')?.type).toBe('select');
    expect(invoice.fields.some((f) => f.key === 'parent')).toBe(true);
  });

  test('supports OpenAPI 3.1 type arrays, multipart binary files, and securitySchemes', () => {
    const spec31 = {
      openapi: '3.1.0',
      components: {
        securitySchemes: {
          bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
          apiKey: { type: 'apiKey', in: 'header', name: 'X-API-Key' },
        },
        schemas: {
          Document: {
            type: 'object',
            required: ['id', 'title'],
            properties: {
              id: { type: 'string' },
              title: { type: ['string', 'null'] },
              attachment: { type: 'string', format: 'binary', contentMediaType: 'application/pdf' },
              coverImage: { type: 'string', format: 'binary' },
            },
          },
        },
      },
    };

    const resources = inferFromOpenAPI(spec31);
    const doc = requireValue(resources.find((r) => r.name === 'documents'));
    expect(doc.fields.find((f) => f.key === 'title')?.type).toBe('text');
    expect(doc.fields.find((f) => f.key === 'attachment')?.type).toBe('file');
    expect(doc.fields.find((f) => f.key === 'coverImage')?.type).toBe('image');

    const schemes = extractOpenApiSecuritySchemes(spec31);
    expect(schemes).toHaveLength(2);
    expect(schemes[0]?.key).toBe('bearerAuth');
    expect(schemes[1]?.in).toBe('header');
  });

  test('parses paths, query/path/header parameters, union branches, pagination envelopes, and multipart uploads', () => {
    const richSpec = {
      openapi: '3.0.3',
      paths: {
        '/api/v1/assets': {
          parameters: [
            { name: 'X-Tenant-Id', in: 'header', required: true, schema: { type: 'string' } },
          ],
          get: {
            operationId: 'listAssets',
            parameters: [
              { name: 'status', in: 'query', schema: { type: 'string', enum: ['active', 'archived'] } },
              { name: 'page', in: 'query', schema: { type: 'integer' } },
            ],
            responses: {
              '200': {
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/AssetPage' },
                  },
                },
              },
            },
          },
          post: {
            operationId: 'uploadAsset',
            requestBody: {
              content: {
                'multipart/form-data': {
                  schema: {
                    type: 'object',
                    required: ['title', 'file'],
                    properties: {
                      title: { type: 'string' },
                      file: { type: 'string', format: 'binary' },
                      galleryImages: { type: 'array', items: { type: 'string', format: 'binary' } },
                    },
                  },
                },
              },
            },
          },
        },
        '/api/v1/assets/{assetId}': {
          parameters: [{ name: 'assetId', in: 'path', required: true, schema: { type: 'string' } }],
          get: { operationId: 'getAsset' },
          patch: { operationId: 'patchAsset' },
          delete: { operationId: 'deleteAsset' },
        },
      },
      components: {
        schemas: {
          AssetPage: {
            type: 'object',
            properties: {
              records: { type: 'array', items: { $ref: '#/components/schemas/Asset' } },
              total: { type: 'integer' },
            },
          },
          Asset: {
            type: 'object',
            required: ['id', 'title'],
            properties: {
              id: { type: 'string' },
              title: { type: 'string' },
              kind: {
                oneOf: [
                  { type: 'string', const: 'pdf' },
                  { type: 'string', const: 'video' },
                ],
              },
              payload: {
                anyOf: [
                  { type: 'object', required: ['url'], properties: { url: { type: 'string', format: 'uri' }, duration: { type: 'integer' } } },
                  { type: 'object', required: ['url'], properties: { url: { type: 'string', format: 'uri' }, pages: { type: 'integer' } } },
                ],
              },
            },
          },
        },
      },
    };

    const ops = extractOpenApiOperations(richSpec);
    const listOp = requireValue(ops.find((o) => o.operationId === 'listAssets'));
    expect(listOp.method).toBe('GET');
    expect(listOp.parameters.map((p) => `${p.in}:${p.name}`)).toEqual([
      'header:X-Tenant-Id',
      'query:status',
      'query:page',
    ]);
    expect(listOp.pagination).toEqual({ listKey: 'records', totalKey: 'total', itemSchemaName: 'Asset' });

    const uploadOp = requireValue(ops.find((o) => o.operationId === 'uploadAsset'));
    expect(uploadOp.hasMultipartUpload).toBe(true);
    expect(uploadOp.multipartFields).toEqual(['file', 'galleryImages']);

    const getOneOp = requireValue(ops.find((o) => o.operationId === 'getAsset'));
    expect(getOneOp.parameters.find((p) => p.in === 'path' && p.name === 'assetId')?.required).toBe(true);

    // Pure pagination wrapper AssetPage should not emit a phantom resource
    const resources = inferFromOpenAPI(richSpec);
    expect(resources.map((r) => r.name)).toEqual(['assets']);
    const asset = requireValue(resources[0]);
    expect(asset.fields.find((f) => f.key === 'kind')?.type).toBe('select');
    expect(asset.fields.find((f) => f.key === 'kind')?.options?.map((o) => o.value)).toEqual(['pdf', 'video']);
    expect(asset.fields.find((f) => f.key === 'file')?.type).toBe('file');
    expect(asset.fields.find((f) => f.key === 'galleryImages')?.type).toBe('images');
    expect(asset.fields.find((f) => f.key === 'payload')?.type).toBe('json');
    expect((asset.meta?.['openapi'] as { pagination?: { listKey: string; totalKey?: string; itemSchemaName?: string } })?.pagination).toEqual({
      listKey: 'records',
      totalKey: 'total',
      itemSchemaName: 'Asset',
    });
  });
});
