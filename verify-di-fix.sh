#!/bin/bash
# Verification script to test NestJS Dependency Injection after fixing type imports
# Run this after starting the server: cd apps/api && pnpm start

echo "=== NestJS Dependency Injection Verification ==="
echo ""
echo "Testing if server can start and resolve all dependencies..."
echo ""

# Test 1: Health check (requires PrismaService DI)
echo "Test 1: Health Check (PrismaService DI)"
RESPONSE=$(curl -s http://localhost:3000/health/ready 2>&1)
if echo "$RESPONSE" | grep -q "ready"; then
    echo "✅ PASS - PrismaService DI working"
else
    echo "❌ FAIL - PrismaService DI broken"
    echo "Response: $RESPONSE"
fi
echo ""

# Test 2: Redirect service (requires LocalCacheService, PrismaService, MetricsService DI)
echo "Test 2: Redirect Service (Multiple DI dependencies)"
RESPONSE=$(curl -s http://localhost:3000/test-404 2>&1)
if echo "$RESPONSE" | grep -q "request_id"; then
    echo "✅ PASS - RedirectService DI working (LocalCacheService, PrismaService, MetricsService)"
else
    echo "❌ FAIL - RedirectService DI broken"
    echo "Response: $RESPONSE"
fi
echo ""

# Test 3: Links service (requires LinksRepository, SnowflakeService, Base62Service, LocalCacheService DI)
echo "Test 3: Root endpoint (General app bootstrap)"
RESPONSE=$(curl -s http://localhost:3000/ 2>&1)
if echo "$RESPONSE" | grep -q "Hello World"; then
    echo "✅ PASS - App bootstrap successful, all DI working"
else
    echo "❌ FAIL - App bootstrap failed"
    echo "Response: $RESPONSE"
fi
echo ""

# Test 4: Check request ID (verifies middleware and filters)
echo "Test 4: Request ID Middleware"
RESPONSE=$(curl -s -i http://localhost:3000/ 2>&1 | grep -i "x-request-id")
if [ ! -z "$RESPONSE" ]; then
    echo "✅ PASS - Request ID middleware working"
    echo "   $RESPONSE"
else
    echo "❌ FAIL - Request ID middleware broken"
fi
echo ""

echo "=== Verification Complete ==="
echo ""
echo "If all tests PASS, NestJS Dependency Injection is working correctly!"
echo "If any FAIL, there may still be 'import type' issues in DI dependencies."
