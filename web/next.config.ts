import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import original from "./next.config.zyrk-original";

// The zyrk Turbopack adapter (next.config.zyrk-turbopack.cjs) knows how to
// resolve the shared zyrk store, but it throws when there is no zyrk
// installation (e.g. npm-based CI). Apply it only when a ready zyrk
// install-state is present; otherwise fall back to the plain config.
type NextConfigModule = typeof original;
type WithZyrk = (config: NextConfigModule, dir: string) => NextConfigModule;

const zyrkStatePath = new URL("./node_modules/.zyrk/install-state.json", import.meta.url);
let config: NextConfigModule = original;

if (existsSync(zyrkStatePath)) {
  const requireCjs = createRequire(import.meta.url);
  const withZyrkTurbopack = requireCjs("./next.config.zyrk-turbopack.cjs") as WithZyrk;
  config = withZyrkTurbopack(original, fileURLToPath(new URL(".", import.meta.url)));
}

export default config;
