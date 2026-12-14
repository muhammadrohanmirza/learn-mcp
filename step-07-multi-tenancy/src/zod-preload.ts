import { z } from "zod";

/**
 * Forces esbuild/Wrangler to execute Zod's `__esm` initializer (`init_zod` ->
 * `init_external` -> `init_schemas2`) before `@modelcontextprotocol/core`
 * evaluates top-level `z.lazy(...)` schemas during Worker startup.
 *
 * Without this preload, esbuild hoists `function lazy()` from `zod/v4`
 * while leaving `var ZodLazy` uninitialized inside a deferred `__esm` block
 * until a later importer of `"zod"` runs.
 */
void z.object({
  _zodPreload: z.lazy(() => z.string()),
});
