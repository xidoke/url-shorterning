#!/usr/bin/env node

/**
 * Generate JWT tokens for testing authorization
 * Usage: node scripts/generate-test-jwt.js [FREE|PAID|ENTERPRISE]
 */

import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-here';
const tier = process.argv[2] || 'FREE';

if (!['FREE', 'PAID', 'ENTERPRISE'].includes(tier)) {
  console.error('Invalid tier. Use: FREE, PAID, or ENTERPRISE');
  process.exit(1);
}

// Create payload matching User structure
const payload = {
  id: '1', // User ID
  email: `test-${tier.toLowerCase()}@example.com`,
  tier: tier,
  iat: Math.floor(Date.now() / 1000),
  exp: Math.floor(Date.now() / 1000) + (60 * 60 * 24), // 24 hours
};

const token = jwt.sign(payload, JWT_SECRET);

console.log('\n📝 JWT Token Generated');
console.log('━'.repeat(80));
console.log(`Tier: ${tier}`);
console.log(`User ID: ${payload.id}`);
console.log(`Email: ${payload.email}`);
console.log(`Expires: ${new Date(payload.exp * 1000).toISOString()}`);
console.log('━'.repeat(80));
console.log('\n🔑 Token:');
console.log(token);
console.log('\n📋 cURL Example:');
console.log(`curl -H "Authorization: Bearer ${token}" http://localhost:3000/api/v1/links`);
console.log('\n');
