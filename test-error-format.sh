#!/bin/bash
# Test script for RFC 9457 Problem Details error format

echo "=== Testing RFC 9457 Error Format ==="
echo ""

echo "Test 1: 404 Not Found (nonexistent route)"
echo "Expected: RFC 9457 format with type, title, status, detail, instance, code, request_id"
curl -s http://localhost:3000/nonexistent
echo -e "\n"

echo "Test 2: Verify Request ID in error"
curl -s -i http://localhost:3000/nonexistent 2>&1 | grep -E "(X-Request-ID|request_id)"
echo ""

echo "Test 3: Check Content-Type header"
curl -s -i http://localhost:3000/nonexistent 2>&1 | grep -i "content-type"
echo ""

echo "Test 4: Test with custom Request ID"
curl -s -H "X-Request-ID: req_CustomTest123" http://localhost:3000/nonexistent
echo -e "\n"

echo "Test 5: Successful request (for comparison)"
curl -s http://localhost:3000/
echo -e "\n"

echo "=== Tests Complete ==="
