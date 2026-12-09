import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { inferFromOpenAPI, extractOpenApiOperations } from '@svadmin/core/inferencer';
import { generateOpenApiClient } from './openapi-codegen';
import { resolveOpenApiDocumentRefs } from './openapi-schema-resolver';
import { executeInfer } from './infer-command';

describe('OpenAPI 3.0 & 3.1 codegen upgrades', () => {
  test('generates securitySchemes client config for bearer, apiKey, basic, and oauth2', () => {
    const spec = {
      openapi: '3.0.3',
      info: { title: 'Secured API', version: '1.0.0' },
      paths: {
        '/orders': {
          get: {
            responses: {
              '200': {
                content: {
                  'application/json': { schema: { $ref: '#/components/schemas/Order' } },
                },
              },
            },
          },
        },
      },
      components: {
        securitySchemes: {
          bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
          apiKeyHeader: { type: 'apiKey', in: 'header', name: 'X-API-Key' },
          apiKeyQuery: { type: 'apiKey', in: 'query', name: 'api_key' },
          basicAuth: { type: 'http', scheme: 'basic' },
          oauth2App: {
            type: 'oauth2',
            flows: {
              clientCredentials: {
                tokenUrl: 'https://auth.example.test/token',
                scopes: { 'orders:read': 'Read orders' },
              },
            },
          },
        },
        schemas: {
          Order: {
            type: 'object',
            required: ['id'],
            properties: {
              id: { type: 'string' },
            },
          },
        },
      },
    };

    const resources = inferFromOpenAPI(spec);
    const code = generateOpenApiClient(resources, { spec });

    expect(code).toContain('export const API_SECURITY_SCHEMES =');
    expect(code).toContain('export interface ApiClientAuthConfig');
    expect(code).toContain('bearerToken?: string | (() => string | Promise<string>);');
    expect(code).toContain('basicAuth?: { username: string; password: string };');
    expect(code).toContain('apiKey?: string | (() => string | Promise<string>);');
    expect(code).toContain('apiKeys?: { apiKeyHeader?:');
    expect(code).toContain('oauth2?: { accessToken?:');
    expect(code).toContain('export function createApiClient(baseUrl = \'/api\', auth?: ApiClientAuthConfig)');
    expect(code).toContain('export function createOpenApiDataProvider(baseUrl = \'/api\', auth?: ApiClientAuthConfig)');
    expect(code).toContain('requestInterceptors:');
  });

  test('resolves external/relative $ref files safely and breaks circular $ref recursion', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-openapi-refs-'));
    try {
      fs.mkdirSync(path.join(tmp, 'schemas'), { recursive: true });
      fs.writeFileSync(
        path.join(tmp, 'schemas', 'address.json'),
        JSON.stringify({
          components: {
            schemas: {
              Address: {
                type: 'object',
                required: ['city'],
                properties: {
                  city: { type: 'string' },
                  zip: { type: 'string' },
                },
              },
            },
          },
        }),
      );
      const specPath = path.join(tmp, 'openapi.json');
      const rootSpec = {
        openapi: '3.1.0',
        info: { title: 'Ref API', version: '1.0.0' },
        paths: {
          '/nodes': { get: { responses: { '200': { description: 'ok' } } } },
        },
        components: {
          schemas: {
            TreeNode: {
              type: 'object',
              required: ['id', 'label'],
              properties: {
                id: { type: 'string' },
                label: { type: 'string' },
                address: { $ref: './schemas/address.json#/components/schemas/Address' },
                children: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/TreeNode' },
                },
              },
            },
          },
        },
      };
      fs.writeFileSync(specPath, JSON.stringify(rootSpec));

      const resolved = resolveOpenApiDocumentRefs(rootSpec, { baseDir: tmp });
      const schemas = (resolved['components'] as Record<string, unknown>)['schemas'] as Record<string, Record<string, unknown>>;
      expect(schemas['Address']).toBeDefined();

      const result = await executeInfer({ file: specPath, type: 'openapi', write: false });
      const apiClient = result.files.find((f) => f.relativePath === 'api-client.ts')?.content ?? '';
      expect(apiClient).toContain('export interface Address');
      expect(apiClient).toContain('city: string;');
      expect(apiClient).toContain('address?: Address;');
      expect(apiClient).toContain('children?: TreeNode[];');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('supports OpenAPI 3.1 nullable type arrays, discriminated oneOf/anyOf, nested objects/arrays, x-enumNames, and custom operation hooks', () => {
    const spec = {
      openapi: '3.1.0',
      info: { title: 'OpenAPI 3.1 Edge Cases', version: '2.0.0' },
      paths: {
        '/invoices': {
          get: { responses: { '200': { description: 'ok' } } },
        },
        '/invoices/{id}/refund': {
          post: {
            operationId: 'refundInvoice',
            parameters: [
              { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
            ],
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    required: ['reason'],
                    properties: {
                      reason: { type: 'string' },
                      amount: { type: ['number', 'null'] },
                    },
                  },
                },
              },
            },
            responses: {
              '200': {
                description: 'Refunded',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      required: ['refundId'],
                      properties: {
                        refundId: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        '/invoices/stats': {
          get: {
            operationId: 'getInvoiceStats',
            responses: {
              '200': {
                description: 'Stats',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      required: ['total'],
                      properties: { total: { type: 'number' } },
                    },
                  },
                },
              },
            },
          },
        },
      },
      components: {
        schemas: {
          InvoiceStatus: {
            type: 'integer',
            enum: [0, 1, 2],
            'x-enumNames': ['Draft', 'Issued', 'Paid'],
          },
          CurrencyCode: {
            type: 'string',
            enum: ['USD', 'EUR', 'CNY'],
          },
          CardPayment: {
            type: 'object',
            required: ['kind', 'last4'],
            properties: {
              kind: { type: 'string', const: 'card' },
              last4: { type: 'string' },
            },
          },
          BankTransfer: {
            type: 'object',
            required: ['kind', 'iban'],
            properties: {
              kind: { type: 'string', const: 'bank' },
              iban: { type: 'string' },
            },
          },
          PaymentMethod: {
            oneOf: [
              { $ref: '#/components/schemas/CardPayment' },
              { $ref: '#/components/schemas/BankTransfer' },
            ],
            discriminator: {
              propertyName: 'kind',
              mapping: {
                card: '#/components/schemas/CardPayment',
                bank: '#/components/schemas/BankTransfer',
              },
            },
          },
          Invoice: {
            type: 'object',
            required: ['id', 'status', 'payment'],
            properties: {
              id: { type: 'string' },
              notes: { type: ['string', 'null'] },
              externalCode: { anyOf: [{ type: 'string' }, { type: 'null' }] },
              legacyAmount: { type: 'number', nullable: true },
              status: { $ref: '#/components/schemas/InvoiceStatus' },
              currency: { $ref: '#/components/schemas/CurrencyCode' },
              payment: { $ref: '#/components/schemas/PaymentMethod' },
              metadata: {
                type: 'object',
                additionalProperties: { type: 'string' },
              },
              shippingAddress: {
                type: 'object',
                required: ['street'],
                properties: {
                  street: { type: 'string' },
                  postalCode: { type: ['string', 'null'] },
                },
              },
              lineItems: {
                type: 'array',
                items: {
                  type: 'object',
                  required: ['sku', 'qty'],
                  properties: {
                    sku: { type: 'string' },
                    qty: { type: 'integer' },
                  },
                },
              },
            },
          },
        },
      },
    };

    const resolvedSpec = resolveOpenApiDocumentRefs(spec);
    const resources = inferFromOpenAPI(resolvedSpec);
    const customOperations = extractOpenApiOperations(resolvedSpec);

    const tbCode = generateOpenApiClient(resources, {
      validator: 'typebox',
      customOperations,
      spec: resolvedSpec,
    });

    expect(tbCode).toContain('export enum InvoiceStatus');
    expect(tbCode).toContain('Draft = 0,');
    expect(tbCode).toContain('Issued = 1,');
    expect(tbCode).toContain('Paid = 2,');
    expect(tbCode).toContain("export type CurrencyCode = 'USD' | 'EUR' | 'CNY';");
    expect(tbCode).toContain('export const CurrencyCodeValues = [');
    expect(tbCode).toContain('export type PaymentMethod = CardPayment | BankTransfer;');
    expect(tbCode).toContain('export interface InvoicesShippingAddress');
    expect(tbCode).toContain('export interface InvoicesLineItemsItem');
    expect(tbCode).toContain('notes?: string | null;');
    expect(tbCode).toContain('externalCode?: string | null;');
    expect(tbCode).toContain('legacyAmount?: number | null;');
    expect(tbCode).toContain('status: InvoiceStatus;');
    expect(tbCode).toContain('payment: PaymentMethod;');
    expect(tbCode).toContain('metadata?: Record<string, string>;');
    expect(tbCode).toContain('shippingAddress?: InvoicesShippingAddress;');
    expect(tbCode).toContain('lineItems?: InvoicesLineItemsItem[];');
    expect(tbCode).toContain('Type.Union([Type.String(), Type.Null()])');
    expect(tbCode).toContain('Type.Union([Type.Number(), Type.Null()])');
    expect(tbCode).toContain('export interface RefundInvoiceRequest');
    expect(tbCode).toContain('export interface RefundInvoiceResponse');
    expect(tbCode).toContain('export const refundInvoiceCommand = defineCommand(');
    expect(tbCode).toContain('export function useRefundInvoice()');
    expect(tbCode).toContain('return useCustomMutation({ command: refundInvoiceCommand });');
    expect(tbCode).toContain('export function useGetInvoiceStats(');
    expect(tbCode).toContain('return useCustom({ command: getInvoiceStatsCommand');

    const zodCode = generateOpenApiClient(resources, {
      validator: 'zod',
      customOperations,
      spec: resolvedSpec,
    });
    expect(zodCode).toContain("z.discriminatedUnion('kind', [CardPaymentSchema, BankTransferSchema])");
    expect(zodCode).toContain('z.string().nullable()');
    expect(zodCode).toContain('z.number().nullable()');
  });
});
