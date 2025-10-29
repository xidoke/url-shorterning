#!/bin/bash
set -e

echo "🐘 Setting up PostgreSQL for local E2E testing on WSL"
echo "=================================================="

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 1. Update package list
echo -e "${YELLOW}📦 Updating package list...${NC}"
sudo apt update

# 2. Install PostgreSQL
echo -e "${YELLOW}📦 Installing PostgreSQL 16...${NC}"
sudo apt install -y postgresql postgresql-contrib

# 3. Start PostgreSQL service
echo -e "${YELLOW}🚀 Starting PostgreSQL service...${NC}"
sudo service postgresql start

# 4. Check PostgreSQL status
echo -e "${YELLOW}✅ Checking PostgreSQL status...${NC}"
sudo service postgresql status

# 5. Create development database and user
echo -e "${YELLOW}🗄️  Creating development database...${NC}"

# Switch to postgres user and run SQL commands
sudo -u postgres psql << EOF
-- Create development user
CREATE USER url_shortener_dev WITH PASSWORD 'dev_password_123';

-- Create development database
CREATE DATABASE url_shortener_dev OWNER url_shortener_dev;

-- Create test database
CREATE DATABASE url_shortener_test OWNER url_shortener_dev;

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE url_shortener_dev TO url_shortener_dev;
GRANT ALL PRIVILEGES ON DATABASE url_shortener_test TO url_shortener_dev;

-- Connect to databases and grant schema privileges
\c url_shortener_dev
GRANT ALL ON SCHEMA public TO url_shortener_dev;

\c url_shortener_test
GRANT ALL ON SCHEMA public TO url_shortener_dev;

-- List databases
\l
EOF

echo ""
echo -e "${GREEN}✅ PostgreSQL setup complete!${NC}"
echo ""
echo "📋 Database Credentials:"
echo "  Host: localhost"
echo "  Port: 5432"
echo "  Dev DB: url_shortener_dev"
echo "  Test DB: url_shortener_test"
echo "  User: url_shortener_dev"
echo "  Password: dev_password_123"
echo ""
echo "📝 Add to your .env file:"
echo "DATABASE_URL=\"postgresql://url_shortener_dev:dev_password_123@localhost:5432/url_shortener_dev\""
echo ""
echo "📝 Add to your .env.test file:"
echo "DATABASE_URL=\"postgresql://url_shortener_dev:dev_password_123@localhost:5432/url_shortener_test\""
echo ""
echo "🚀 Next steps:"
echo "  1. Copy .env.example to .env"
echo "  2. Update DATABASE_URL in .env and .env.test"
echo "  3. Run: pnpm --filter=@xidoke/database db:migrate:deploy"
echo "  4. Run: pnpm --filter=@xidoke/database db:seed"
echo ""
