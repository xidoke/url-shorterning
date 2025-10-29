-- ==================== FIX: Remove Auto-Increment Sequences ====================
--
-- Problem: Initial migration used BIGSERIAL for users.id and collections.id,
-- creating PostgreSQL sequences (users_id_seq, collections_id_seq).
--
-- However, the Prisma schema expects application-generated Snowflake IDs,
-- not database-generated sequential IDs. This causes conflicts when:
-- 1. Seed data uses small IDs (1, 2, 3)
-- 2. Sequences aren't updated
-- 3. Any code tries to use default values
--
-- Solution: Convert BIGSERIAL columns to plain BIGINT and drop sequences.
-- ================================================================================

-- Drop the sequence for users.id
ALTER TABLE "users" ALTER COLUMN "id" DROP DEFAULT;
DROP SEQUENCE IF EXISTS "users_id_seq";

-- Drop the sequence for collections.id
ALTER TABLE "collections" ALTER COLUMN "id" DROP DEFAULT;
DROP SEQUENCE IF EXISTS "collections_id_seq";

-- Note: links.id never had BIGSERIAL, so no changes needed
-- Note: All IDs will now be application-generated via SnowflakeService
