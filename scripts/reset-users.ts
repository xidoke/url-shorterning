import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function resetUsers() {
	console.log("🔄 Resetting users table...");

	// Delete all users (cascade will delete related data)
	const deleted = await prisma.user.deleteMany();
	console.log(`✅ Deleted ${deleted.count} users`);

	// Reset the sequence
	await prisma.$executeRawUnsafe(
		`ALTER SEQUENCE users_id_seq RESTART WITH 1`,
	);
	console.log("✅ Reset users_id_seq sequence");

	console.log("🎉 Users table reset complete!");
}

resetUsers()
	.catch((e) => {
		console.error("❌ Error:", e);
		process.exit(1);
	})
	.finally(async () => {
		await prisma.$disconnect();
	});
