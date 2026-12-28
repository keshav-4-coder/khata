// Runs first on Vercel, so a missing database gives a clear message instead of a long error.
if (!process.env.DATABASE_URL) {
  console.error("\nNo database yet. In this Vercel project open Storage, create a Neon database, connect it, then redeploy.\n");
  process.exit(1);
}
