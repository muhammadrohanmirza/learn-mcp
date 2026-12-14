import { loadEnvOrDevVar, migrateDatabaseTarget } from "./lib/neon-migrator.ts";

async function main(): Promise<void> {
  const isDryRun = process.argv.includes("--dry-run");
  const databaseUrl = loadEnvOrDevVar("DATABASE_URL");
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL is not set. Add DATABASE_URL to .dev.vars or pass it in the environment."
    );
  }

  const result = await migrateDatabaseTarget("shared:HYPERDRIVE", databaseUrl, {
    dryRun: isDryRun,
  });

  if (!isDryRun) {
    console.log(
      result.appliedFiles.length === 0
        ? "All Neon migrations are already up to date."
        : `Successfully applied ${result.appliedFiles.length} Neon migration(s).`
    );
  }
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : "Migration failed.";
  console.error(`Neon migration error: ${message}`);
  process.exitCode = 1;
});
