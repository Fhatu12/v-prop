import { existsSync } from "node:fs";
import { assertDestructiveSeedAllowed } from "./seed-safety";
import { runDestructiveSeedCli } from "./synthetic-baseline";

const loadEnvFile = (
  process as NodeJS.Process & { loadEnvFile?: (path?: string) => void }
).loadEnvFile;

if (existsSync(".env.local")) {
  loadEnvFile?.(".env.local");
} else if (existsSync(".env")) {
  loadEnvFile?.(".env");
}

async function main() {
  assertDestructiveSeedAllowed();
  await runDestructiveSeedCli();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
