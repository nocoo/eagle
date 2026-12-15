import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const git = (...args: string[]) =>
  execFileSync("git", args, { encoding: "utf8" }).trim();
if (git("status", "--porcelain"))
  throw new Error(
    "Commit the release before deploying; the health endpoint must identify the exact source revision.",
  );
const revision = git("rev-parse", "HEAD");
// The app ships on its own cadence and many releases carry no app asset, so `/api/live` may
// only claim a version that is actually attached to a GitHub release. That claim is the
// manifest's, never the app's source version.
const manifest = JSON.parse(readFileSync("package.json", "utf8")) as {
  config?: { publishedMacosVersion?: string; macosReleaseUrl?: string };
};
const macosVersion = manifest.config?.publishedMacosVersion;
const macosReleaseUrl = manifest.config?.macosReleaseUrl;
const cfBin = resolve("node_modules/.bin/cf");
const webDir = resolve("apps/web");
const workerConfigPath = resolve(
  webDir,
  ".cloudflare/output/v1/workers/default/worker.config.json",
);
const env: NodeJS.ProcessEnv = {
  ...process.env,
  BUILD_REVISION: revision,
  ...(macosVersion === undefined ? {} : { MACOS_VERSION: macosVersion }),
  ...(macosReleaseUrl === undefined
    ? {}
    : { MACOS_RELEASE_URL: macosReleaseUrl }),
};

const prebuilt = process.argv.includes("--prebuilt");
if (prebuilt) {
  if (!existsSync(workerConfigPath)) {
    throw new Error(
      "prebuilt web artifact missing: apps/web/.cloudflare/output/v1/workers/default/worker.config.json not found",
    );
  }
  const workerConfig = JSON.parse(readFileSync(workerConfigPath, "utf8")) as {
    env?: Record<string, { value?: string }>;
  };
  if (workerConfig.env?.BUILD_REVISION?.value !== revision) {
    throw new Error(
      `prebuilt artifact revision ${workerConfig.env?.BUILD_REVISION?.value ?? "missing"} does not match HEAD ${revision}`,
    );
  }
} else {
  execFileSync(cfBin, ["build"], { cwd: webDir, env, stdio: "inherit" });
}

execFileSync(cfBin, ["deploy", "--prebuilt", "--mode", "production"], {
  cwd: webDir,
  env,
  stdio: "inherit",
});
