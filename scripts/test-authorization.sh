#!/bin/bash

# Authorization Test Script
# Tests all authorization scenarios with real data

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Test counters
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

# JWT Tokens
FREE_TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIiwiZW1haWwiOiJmcmVlQGV4YW1wbGUuY29tIiwidGllciI6IkZSRUUiLCJpYXQiOjE3NjE0Njg4NjgsImV4cCI6MTc2MTU1NTI2OH0.WTJ7eIUqgliqLPAbz60spkvrkaGzEV99HV69rdODyXw"
PAID_TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIyIiwiZW1haWwiOiJwYWlkQGV4YW1wbGUuY29tIiwidGllciI6IlBBSUQiLCJpYXQiOjE3NjE0Njg4NjgsImV4cCI6MTc2MTU1NTI2OH0.xms6GwcHvgUDp4tlmAu4eq7Y7eNxnOs5Bf4dPUzhxNg"
ENTERPRISE_TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIzIiwiZW1haWwiOiJlbnRlcnByaXNlQGV4YW1wbGUuY29tIiwidGllciI6IkVOVEVSUFJJU0UiLCJpYXQiOjE3NjE0Njg4NjgsImV4cCI6MTc2MTU1NTI2OH0.eXYr1U2lyYKjV5bv-BF0ffkbFndWhZDztm5abOv5arQ"

BASE_URL="http://localhost:3000"

# Helper functions
test_endpoint() {
    local name="$1"
    local method="$2"
    local endpoint="$3"
    local token="$4"
    local expected_status="$5"

    TOTAL_TESTS=$((TOTAL_TESTS + 1))

    if [ -n "$token" ]; then
        response=$(curl -s -w "\n%{http_code}" -X "$method" \
            -H "Authorization: Bearer $token" \
            -H "Content-Type: application/json" \
            "$BASE_URL$endpoint")
    else
        response=$(curl -s -w "\n%{http_code}" -X "$method" \
            "$BASE_URL$endpoint")
    fi

    status=$(echo "$response" | tail -n1)
    body=$(echo "$response" | head -n-1)

    if [ "$status" == "$expected_status" ]; then
        echo -e "${GREEN}✅ PASS${NC} | $name (HTTP $status)"
        PASSED_TESTS=$((PASSED_TESTS + 1))
    else
        echo -e "${RED}❌ FAIL${NC} | $name (Expected: $expected_status, Got: $status)"
        echo "$body"
        FAILED_TESTS=$((FAILED_TESTS + 1))
    fi
}

# Print header
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}   🧪 AUTHORIZATION TEST SUITE${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# ==================== PUBLIC ENDPOINTS ====================
echo -e "${YELLOW}📂 Testing Public Endpoints${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

test_endpoint "Health check" "GET" "/health" "" "200"
test_endpoint "Redirect to existing link (FREE user)" "GET" "/free001" "" "302"
test_endpoint "Redirect to existing link (PAID user)" "GET" "/paid001" "" "302"
test_endpoint "Redirect to non-existent link" "GET" "/notfound" "" "404"
test_endpoint "Redirect to expired link" "GET" "/expired" "" "410"
echo ""

# ==================== AUTHENTICATION TESTS ====================
echo -e "${YELLOW}🔐 Testing Authentication${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

test_endpoint "Get profile without token" "GET" "/api/v1/users/me" "" "401"
test_endpoint "Get profile with invalid token" "GET" "/api/v1/users/me" "invalid-token" "401"
test_endpoint "Get profile with FREE token" "GET" "/api/v1/users/me" "$FREE_TOKEN" "200"
test_endpoint "Get profile with PAID token" "GET" "/api/v1/users/me" "$PAID_TOKEN" "200"
test_endpoint "Get profile with ENTERPRISE token" "GET" "/api/v1/users/me" "$ENTERPRISE_TOKEN" "200"
echo ""

# ==================== TIER-BASED AUTHORIZATION ====================
echo -e "${YELLOW}🎭 Testing Tier-Based Authorization${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# All tiers can list links
test_endpoint "FREE tier: List own links" "GET" "/api/v1/links" "$FREE_TOKEN" "200"
test_endpoint "PAID tier: List own links" "GET" "/api/v1/links" "$PAID_TOKEN" "200"
test_endpoint "ENTERPRISE tier: List own links" "GET" "/api/v1/links" "$ENTERPRISE_TOKEN" "200"

# Analytics access (PAID+ only)
echo ""
echo -e "${BLUE}Testing Analytics Access (PAID/ENTERPRISE only)${NC}"
test_endpoint "FREE tier: Get analytics (should FAIL)" "GET" "/api/v1/links/1001/stats" "$FREE_TOKEN" "403"
test_endpoint "PAID tier: Get analytics" "GET" "/api/v1/links/2001/stats" "$PAID_TOKEN" "200"
test_endpoint "ENTERPRISE tier: Get analytics" "GET" "/api/v1/links/3001/stats" "$ENTERPRISE_TOKEN" "200"
echo ""

# ==================== OWNERSHIP-BASED AUTHORIZATION ====================
echo -e "${YELLOW}🔒 Testing Ownership-Based Authorization${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# FREE user accessing own link
test_endpoint "FREE user: Get own link (1001)" "GET" "/api/v1/links/1001" "$FREE_TOKEN" "200"

# FREE user trying to access PAID user's link
test_endpoint "FREE user: Get PAID user's link (should FAIL)" "GET" "/api/v1/links/2001" "$FREE_TOKEN" "403"

# PAID user accessing own link
test_endpoint "PAID user: Get own link (2001)" "GET" "/api/v1/links/2001" "$PAID_TOKEN" "200"

# PAID user trying to access FREE user's link
test_endpoint "PAID user: Get FREE user's link (should FAIL)" "GET" "/api/v1/links/1001" "$PAID_TOKEN" "403"

# ENTERPRISE user accessing own link
test_endpoint "ENTERPRISE user: Get own link (3001)" "GET" "/api/v1/links/3001" "$ENTERPRISE_TOKEN" "200"
echo ""

# ==================== SUMMARY ====================
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}   📊 TEST SUMMARY${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "Total Tests:  $TOTAL_TESTS"
echo -e "${GREEN}Passed:       $PASSED_TESTS${NC}"
echo -e "${RED}Failed:       $FAILED_TESTS${NC}"
echo ""

if [ $FAILED_TESTS -eq 0 ]; then
    echo -e "${GREEN}✅ ALL TESTS PASSED!${NC}"
    exit 0
else
    echo -e "${RED}❌ SOME TESTS FAILED${NC}"
    exit 1
fi
