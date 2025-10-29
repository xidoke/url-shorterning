#!/usr/bin/env node

/**
 * Sync Postman Collection from Swagger/OpenAPI
 *
 * This script automatically generates a Postman collection from the OpenAPI specification.
 *
 * Usage:
 *   node scripts/sync-postman.js [--url=URL] [--output=FILE]
 *
 * Options:
 *   --url     OpenAPI JSON URL (default: http://localhost:3000/docs-json)
 *   --output  Output file path (default: postman/URL-Shortener-API.postman_collection.json)
 *   --help    Show this help message
 *
 * Examples:
 *   # Sync from local server
 *   node scripts/sync-postman.js
 *
 *   # Sync from custom URL
 *   node scripts/sync-postman.js --url=https://api.example.com/docs-json
 *
 *   # Custom output location
 *   node scripts/sync-postman.js --output=custom-collection.json
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Parse command-line arguments
const args = process.argv.slice(2);
const options = {
  url: 'http://localhost:3000/docs-json',
  output: path.resolve(__dirname, '../postman/URL-Shortener-API.postman_collection.json'),
  help: false,
};

for (const arg of args) {
  if (arg === '--help' || arg === '-h') {
    options.help = true;
  } else if (arg.startsWith('--url=')) {
    options.url = arg.substring(6);
  } else if (arg.startsWith('--output=')) {
    options.output = path.resolve(__dirname, '..', arg.substring(9));
  }
}

if (options.help) {
  console.log(`
📚 Sync Postman Collection from Swagger/OpenAPI

Usage:
  node scripts/sync-postman.js [--url=URL] [--output=FILE]

Options:
  --url     OpenAPI JSON URL (default: http://localhost:3000/docs-json)
  --output  Output file path (default: postman/URL-Shortener-API.postman_collection.json)
  --help    Show this help message

Examples:
  # Sync from local server
  node scripts/sync-postman.js

  # Sync from custom URL
  node scripts/sync-postman.js --url=https://api.example.com/docs-json

  # Custom output location
  node scripts/sync-postman.js --output=custom-collection.json
`);
  process.exit(0);
}

/**
 * Fetch OpenAPI specification from URL
 */
async function fetchOpenAPISpec(url) {
  console.log(`📥 Fetching OpenAPI spec from: ${url}`);

  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const spec = await response.json();
    console.log(`✅ OpenAPI spec fetched successfully`);
    console.log(`   Title: ${spec.info?.title || 'Unknown'}`);
    console.log(`   Version: ${spec.info?.version || 'Unknown'}`);
    console.log(`   Endpoints: ${Object.keys(spec.paths || {}).length}`);

    return spec;
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      console.error(`\n❌ Error: Cannot connect to ${url}`);
      console.error('   Make sure the API server is running: pnpm dev\n');
    } else {
      console.error(`\n❌ Error fetching OpenAPI spec: ${error.message}\n`);
    }
    process.exit(1);
  }
}

/**
 * Convert OpenAPI spec to Postman collection
 *
 * This is a simplified converter. For production use, consider:
 * - openapi-to-postmanv2 package
 * - Postman's official converter API
 */
function convertToPostmanCollection(openAPISpec) {
  console.log(`🔄 Converting OpenAPI to Postman collection...`);

  const collection = {
    info: {
      name: openAPISpec.info?.title || 'API Collection',
      description: openAPISpec.info?.description || '',
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
      version: openAPISpec.info?.version || '1.0.0',
    },
    variable: [
      {
        key: 'base_url',
        value: openAPISpec.servers?.[0]?.url || 'http://localhost:3000',
        type: 'string',
      },
      {
        key: 'access_token',
        value: '',
        type: 'string',
      },
      {
        key: 'refresh_token',
        value: '',
        type: 'string',
      },
    ],
    auth: {
      type: 'bearer',
      bearer: [
        {
          key: 'token',
          value: '{{access_token}}',
          type: 'string',
        },
      ],
    },
    item: [],
  };

  // Group endpoints by tags
  const groups = {};

  for (const [pathKey, pathItem] of Object.entries(openAPISpec.paths || {})) {
    for (const [method, operation] of Object.entries(pathItem)) {
      if (['get', 'post', 'put', 'patch', 'delete'].includes(method)) {
        const tag = operation.tags?.[0] || 'Other';

        if (!groups[tag]) {
          groups[tag] = {
            name: tag,
            item: [],
          };
        }

        // Build request
        const request = {
          name: operation.summary || `${method.toUpperCase()} ${pathKey}`,
          request: {
            method: method.toUpperCase(),
            header: [],
            url: {
              raw: `{{base_url}}${pathKey}`,
              host: ['{{base_url}}'],
              path: pathKey.split('/').filter(Boolean),
            },
          },
          response: [],
        };

        // Add auth header if security is required
        if (operation.security && operation.security.length > 0) {
          request.request.auth = {
            type: 'bearer',
            bearer: [
              {
                key: 'token',
                value: '{{access_token}}',
                type: 'string',
              },
            ],
          };
        }

        // Add request body for POST/PUT/PATCH
        if (['post', 'put', 'patch'].includes(method) && operation.requestBody) {
          const content = operation.requestBody.content?.['application/json'];
          if (content?.schema) {
            request.request.body = {
              mode: 'raw',
              raw: JSON.stringify(generateExampleFromSchema(content.schema), null, 2),
              options: {
                raw: {
                  language: 'json',
                },
              },
            };
            request.request.header.push({
              key: 'Content-Type',
              value: 'application/json',
            });
          }
        }

        // Add query parameters
        if (operation.parameters) {
          const queryParams = operation.parameters.filter(p => p.in === 'query');
          if (queryParams.length > 0) {
            request.request.url.query = queryParams.map(p => ({
              key: p.name,
              value: p.example || p.schema?.example || '',
              description: p.description || '',
              disabled: !p.required,
            }));
          }
        }

        // Add description
        if (operation.description) {
          request.request.description = operation.description;
        }

        groups[tag].item.push(request);
      }
    }
  }

  // Add groups to collection
  collection.item = Object.values(groups);

  console.log(`✅ Conversion complete`);
  console.log(`   Groups: ${collection.item.length}`);
  console.log(`   Total requests: ${collection.item.reduce((sum, group) => sum + group.item.length, 0)}`);

  return collection;
}

/**
 * Generate example value from JSON Schema
 */
function generateExampleFromSchema(schema) {
  if (schema.example) {
    return schema.example;
  }

  if (schema.type === 'object' && schema.properties) {
    const example = {};
    for (const [key, prop] of Object.entries(schema.properties)) {
      example[key] = generateExampleFromSchema(prop);
    }
    return example;
  }

  if (schema.type === 'array' && schema.items) {
    return [generateExampleFromSchema(schema.items)];
  }

  // Default examples by type
  const defaults = {
    string: schema.format === 'email' ? 'user@example.com' : 'example',
    number: 0,
    integer: 0,
    boolean: false,
  };

  return defaults[schema.type] || null;
}

/**
 * Save Postman collection to file
 */
function saveCollection(collection, outputPath) {
  console.log(`💾 Saving Postman collection to: ${outputPath}`);

  try {
    // Ensure directory exists
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Write file with pretty formatting
    fs.writeFileSync(outputPath, JSON.stringify(collection, null, 2), 'utf8');

    console.log(`✅ Postman collection saved successfully`);
    console.log(`   File size: ${(fs.statSync(outputPath).size / 1024).toFixed(2)} KB`);
  } catch (error) {
    console.error(`\n❌ Error saving collection: ${error.message}\n`);
    process.exit(1);
  }
}

/**
 * Main execution
 */
async function main() {
  console.log(`\n🚀 Postman Collection Sync\n`);
  console.log(`Configuration:`);
  console.log(`  OpenAPI URL: ${options.url}`);
  console.log(`  Output File: ${options.output}\n`);

  try {
    // Step 1: Fetch OpenAPI spec
    const openAPISpec = await fetchOpenAPISpec(options.url);

    // Step 2: Convert to Postman collection
    const postmanCollection = convertToPostmanCollection(openAPISpec);

    // Step 3: Save to file
    saveCollection(postmanCollection, options.output);

    console.log(`\n✅ Sync complete! 🎉\n`);
    console.log(`Next steps:`);
    console.log(`  1. Import collection into Postman`);
    console.log(`  2. Set 'base_url' environment variable`);
    console.log(`  3. Start testing your API!\n`);
  } catch (error) {
    console.error(`\n❌ Sync failed: ${error.message}\n`);
    process.exit(1);
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { fetchOpenAPISpec, convertToPostmanCollection, saveCollection };
