// Managed by explicit zyrk next --turbopack; original configuration is preserved.
import { fileURLToPath } from "node:url";
import original from "./next.config.zyrk-original";
import withZyrkTurbopack from "./next.config.zyrk-turbopack.cjs";

export default withZyrkTurbopack(original, fileURLToPath(new URL(".", import.meta.url)));
