#!/usr/bin/env node
/**
 * Setup script for cross-platform .env management
 *
 * This script copies the root .env to packages that need it (e.g., database for Prisma CLI).
 * It's cross-platform compatible and doesn't rely on symlinks.
 *
 * Run: pnpm setup:env
 */

import { existsSync, copyFileSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const ROOT_DIR = resolve(__dirname, '..');
const ROOT_ENV = resolve(ROOT_DIR, '.env');
const ROOT_ENV_EXAMPLE = resolve(ROOT_DIR, '.env.example');

// Packages that need .env (for Prisma CLI, etc.)
const PACKAGES_NEEDING_ENV = [
  'packages/database',
];

console.log('🔧 Setting up environment files...\n');

// 1. Check if root .env exists, if not copy from .env.example
if (!existsSync(ROOT_ENV)) {
  if (existsSync(ROOT_ENV_EXAMPLE)) {
    copyFileSync(ROOT_ENV_EXAMPLE, ROOT_ENV);
    console.log('✅ Created .env from .env.example');
  } else {
    console.error('❌ Error: .env.example not found in root');
    process.exit(1);
  }
} else {
  console.log('✓ Root .env already exists');
}

// 2. Copy .env to packages that need it
for (const packagePath of PACKAGES_NEEDING_ENV) {
  const targetEnv = resolve(ROOT_DIR, packagePath, '.env');

  try {
    // Remove existing symlink if any (for migration)
    if (existsSync(targetEnv)) {
      const stats = readFileSync(targetEnv, 'utf-8');
      const rootStats = readFileSync(ROOT_ENV, 'utf-8');

      if (stats === rootStats) {
        console.log(`✓ ${packagePath}/.env is already up to date`);
        continue;
      }
    }

    copyFileSync(ROOT_ENV, targetEnv);
    console.log(`✅ Copied .env to ${packagePath}/`);
  } catch (error) {
    console.error(`❌ Failed to copy .env to ${packagePath}:`, error.message);
  }
}

console.log('\n🎉 Environment setup complete!');
console.log('\n💡 Note: Run this script after updating .env to sync changes:');
console.log('   pnpm setup:env\n');
