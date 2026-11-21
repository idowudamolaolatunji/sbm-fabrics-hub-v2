// Load .env / .env.local the same way `next dev` does, so scripts see MONGO_URL etc.
import { loadEnvConfig } from "@next/env";

export function loadEnv() {
  loadEnvConfig(process.cwd(), false, { info: () => {}, error: console.error });
}
