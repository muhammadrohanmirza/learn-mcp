import { createRequire } from "node:module";
import path from "node:path";
import { defineConfig } from "vitest/config";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-pool-workers";

const require = createRequire(import.meta.url);

// Provide a non-secret dummy Postgres URL for @cloudflare/vitest-pool-workers
// when HYPERDRIVE is configured in wrangler.jsonc without a live local DB.
process.env.CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE ??=
  "postgresql://stockroom_app:test@127.0.0.1:5432/neondb";

export default defineConfig(async () => {
  const migrationsPath = path.join(import.meta.dirname, "migrations");
  const migrations = await readD1Migrations(migrationsPath);

  return {
    test: {
      testTimeout: 15000,
    },
    resolve: {
      alias: {
        pg: require.resolve("pg"),
        "pg-cloudflare": path.join(
          path.dirname(require.resolve("pg-cloudflare/package.json")),
          "dist/index.js"
        ),
        "pg-protocol": require.resolve("pg-protocol"),
        "pg-connection-string": require.resolve("pg-connection-string"),
        "pg-pool": require.resolve("pg-pool"),
        "pg-types": require.resolve("pg-types"),
      },
    },
    plugins: [
      cloudflareTest({
        wrangler: { configPath: "./wrangler.jsonc" },
        miniflare: {
          hyperdrives: {
            HYPERDRIVE: "postgresql://stockroom_app:test@127.0.0.1:5432/neondb",
          },
          kvNamespaces: ["COMPANY_SETTINGS"],
          bindings: {
            TEST_MIGRATIONS: migrations,
            BETTER_AUTH_SECRET:
              "vitest-test-secret-for-stockroom-step-05-at-least-32-chars",
          },
        },
      }),
    ],
  };
});
