import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcrypt";

const prisma = new PrismaClient();

// Simple Snowflake ID generator for seeding
// Format: [timestamp:41][region:3][worker:10][sequence:10]
class SnowflakeIdGenerator {
	private epoch = 1609459200000n; // 2021-01-01 00:00:00 UTC
	private regionBits = 3n;
	private workerBits = 10n;
	private sequenceBits = 10n;

	private regionId: bigint;
	private workerId: bigint;
	private sequence = 0n;
	private lastTimestamp = 0n;

	constructor(regionId = 0, workerId = 0) {
		this.regionId = BigInt(regionId);
		this.workerId = BigInt(workerId);
	}

	generateId(): bigint {
		let timestamp = BigInt(Date.now()) - this.epoch;

		if (timestamp === this.lastTimestamp) {
			this.sequence = (this.sequence + 1n) & ((1n << this.sequenceBits) - 1n);
			if (this.sequence === 0n) {
				// Sequence overflow, wait for next millisecond
				while (timestamp <= this.lastTimestamp) {
					timestamp = BigInt(Date.now()) - this.epoch;
				}
			}
		} else {
			this.sequence = 0n;
		}

		this.lastTimestamp = timestamp;

		return (
			(timestamp << (this.regionBits + this.workerBits + this.sequenceBits)) |
			(this.regionId << (this.workerBits + this.sequenceBits)) |
			(this.workerId << this.sequenceBits) |
			this.sequence
		);
	}
}

const idGenerator = new SnowflakeIdGenerator();

/**
 * Database Seed Script
 * Creates test data for all user tiers with sample links and collections
 */
async function main() {
	console.log("🌱 Start seeding database...\n");

	// Clear existing data (in reverse order of dependencies)
	console.log("🗑️  Clearing existing data...");
	await prisma.link.deleteMany({});
	await prisma.collection.deleteMany({});
	await prisma.user.deleteMany({});
	console.log("✅ Cleared existing data\n");

	// Password for all test users: "Password123!"
	const password = "Password123!";
	const passwordHash = await bcrypt.hash(password, 10);

	console.log("👥 Creating test users...");

	// 1. FREE Tier User
	const freeUser = await prisma.user.create({
		data: {
			id: idGenerator.generateId(),
			email: "free@example.com",
			passwordHash,
			name: "Free User",
			tier: "FREE",
			emailVerified: true,
		},
	});
	console.log(
		`✅ Created FREE tier user: ${freeUser.email} (ID: ${freeUser.id})`,
	);

	// 2. PAID Tier User
	const paidUser = await prisma.user.create({
		data: {
			id: idGenerator.generateId(),
			email: "paid@example.com",
			passwordHash,
			name: "Paid User",
			tier: "PAID",
			emailVerified: true,
		},
	});
	console.log(
		`✅ Created PAID tier user: ${paidUser.email} (ID: ${paidUser.id})`,
	);

	// 3. ENTERPRISE Tier User
	const enterpriseUser = await prisma.user.create({
		data: {
			id: idGenerator.generateId(),
			email: "enterprise@example.com",
			passwordHash,
			name: "Enterprise User",
			tier: "ENTERPRISE",
			emailVerified: true,
		},
	});
	console.log(
		`✅ Created ENTERPRISE tier user: ${enterpriseUser.email} (ID: ${enterpriseUser.id})\n`,
	);

	// Create sample links for FREE user
	console.log("🔗 Creating links for FREE user...");
	const freeLink1 = await prisma.link.create({
		data: {
			id: idGenerator.generateId(),
			shortCode: "free001",
			longUrl: "https://example.com/free-link-1",
			title: "Free User Link 1",
			description: "Sample link for FREE tier user",
			userId: freeUser.id,
			status: "ACTIVE",
		},
	});
	console.log(`  ✅ Created: /${freeLink1.shortCode} → ${freeLink1.longUrl}`);

	const freeLink2 = await prisma.link.create({
		data: {
			id: idGenerator.generateId(),
			shortCode: "free002",
			longUrl: "https://example.com/free-link-2",
			title: "Free User Link 2",
			userId: freeUser.id,
			status: "ACTIVE",
		},
	});
	console.log(`  ✅ Created: /${freeLink2.shortCode} → ${freeLink2.longUrl}\n`);

	// Create collection and links for PAID user
	console.log("🔗 Creating collection and links for PAID user...");
	const paidCollection = await prisma.collection.create({
		data: {
			id: idGenerator.generateId(),
			name: "Work Projects",
			description: "Links related to work projects",
			userId: paidUser.id,
		},
	});
	console.log(`  ✅ Created collection: "${paidCollection.name}"`);

	const paidLink1 = await prisma.link.create({
		data: {
			id: idGenerator.generateId(),
			shortCode: "paid001",
			longUrl: "https://example.com/paid-link-1",
			title: "Project Documentation",
			description: "Internal project docs",
			userId: paidUser.id,
			collectionId: paidCollection.id,
			status: "ACTIVE",
			clickCount: 42n,
		},
	});
	console.log(`  ✅ Created: /${paidLink1.shortCode} → ${paidLink1.longUrl}`);

	const paidLink2 = await prisma.link.create({
		data: {
			id: idGenerator.generateId(),
			shortCode: "paid002",
			longUrl: "https://example.com/paid-link-2",
			title: "Team Dashboard",
			userId: paidUser.id,
			collectionId: paidCollection.id,
			status: "ACTIVE",
			clickCount: 128n,
		},
	});
	console.log(`  ✅ Created: /${paidLink2.shortCode} → ${paidLink2.longUrl}`);

	const paidLink3 = await prisma.link.create({
		data: {
			id: idGenerator.generateId(),
			shortCode: "paid003",
			longUrl: "https://example.com/paid-link-3",
			title: "Standalone Link",
			description: "Not in any collection",
			userId: paidUser.id,
			status: "ACTIVE",
		},
	});
	console.log(`  ✅ Created: /${paidLink3.shortCode} → ${paidLink3.longUrl}\n`);

	// Create collections and links for ENTERPRISE user
	console.log("🔗 Creating collections and links for ENTERPRISE user...");
	const enterpriseCollection1 = await prisma.collection.create({
		data: {
			id: idGenerator.generateId(),
			name: "Marketing Campaigns",
			description: "All marketing campaign links",
			userId: enterpriseUser.id,
		},
	});
	console.log(`  ✅ Created collection: "${enterpriseCollection1.name}"`);

	const enterpriseCollection2 = await prisma.collection.create({
		data: {
			id: idGenerator.generateId(),
			name: "Partner Links",
			description: "Shared with partners",
			userId: enterpriseUser.id,
		},
	});
	console.log(`  ✅ Created collection: "${enterpriseCollection2.name}"`);

	const enterpriseLink1 = await prisma.link.create({
		data: {
			id: idGenerator.generateId(),
			shortCode: "ent001",
			longUrl: "https://example.com/campaign-landing",
			title: "Q1 Campaign Landing Page",
			description: "Main landing page for Q1 campaign",
			userId: enterpriseUser.id,
			collectionId: enterpriseCollection1.id,
			status: "ACTIVE",
			clickCount: 1547n,
		},
	});
	console.log(
		`  ✅ Created: /${enterpriseLink1.shortCode} → ${enterpriseLink1.longUrl}`,
	);

	const enterpriseLink2 = await prisma.link.create({
		data: {
			id: idGenerator.generateId(),
			shortCode: "ent002",
			longUrl: "https://example.com/partner-portal",
			title: "Partner Portal Access",
			userId: enterpriseUser.id,
			collectionId: enterpriseCollection2.id,
			status: "ACTIVE",
			clickCount: 892n,
		},
	});
	console.log(
		`  ✅ Created: /${enterpriseLink2.shortCode} → ${enterpriseLink2.longUrl}`,
	);

	const enterpriseLink3 = await prisma.link.create({
		data: {
			id: idGenerator.generateId(),
			shortCode: "ent003",
			longUrl: "https://example.com/analytics-dashboard",
			title: "Analytics Dashboard",
			description: "Enterprise analytics access",
			userId: enterpriseUser.id,
			status: "ACTIVE",
			clickCount: 2341n,
		},
	});
	console.log(
		`  ✅ Created: /${enterpriseLink3.shortCode} → ${enterpriseLink3.longUrl}`,
	);

	// Create expired link for testing
	const expiredLink = await prisma.link.create({
		data: {
			id: idGenerator.generateId(),
			shortCode: "expired",
			longUrl: "https://example.com/expired-link",
			title: "Expired Link",
			description: "This link has expired",
			userId: paidUser.id,
			status: "ACTIVE",
			expiresAt: new Date("2025-01-01"), // Expired date
		},
	});
	console.log(`  ✅ Created expired link: /${expiredLink.shortCode}\n`);

	// Summary
	console.log("📊 Seeding Summary:");
	console.log("━".repeat(80));
	console.log(`Users created: 3 (1 FREE, 1 PAID, 1 ENTERPRISE)`);
	console.log(`Collections created: 3`);
	console.log(`Links created: 9`);
	console.log("━".repeat(80));
	console.log("\n🔑 Test Credentials:");
	console.log("━".repeat(80));
	console.log(
		"Email: free@example.com       | Password: Password123! | Tier: FREE",
	);
	console.log(
		"Email: paid@example.com       | Password: Password123! | Tier: PAID",
	);
	console.log(
		"Email: enterprise@example.com | Password: Password123! | Tier: ENTERPRISE",
	);
	console.log("━".repeat(80));
	console.log("\n📝 Sample Test URLs:");
	console.log("━".repeat(80));
	console.log("http://localhost:3000/free001  (FREE user link)");
	console.log("http://localhost:3000/paid001  (PAID user link)");
	console.log("http://localhost:3000/ent001   (ENTERPRISE user link)");
	console.log(
		"http://localhost:3000/expired  (Expired link - should return 410)",
	);
	console.log("━".repeat(80));
	console.log("\n✅ Seeding finished successfully!\n");
}

main()
	.then(async () => {
		await prisma.$disconnect();
	})
	.catch(async (e) => {
		console.error(e);
		await prisma.$disconnect();
		process.exit(1);
	});
