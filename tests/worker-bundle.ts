import { build } from "vite";

export async function bundleWorker(
  entry: string,
  outDir: string,
  entryFileName = "entry.js",
) {
  const result = await build({
    configFile: false,
    logLevel: "silent",
    resolve: {
      conditions: ["workerd", "worker", "browser", "module", "default"],
    },
    build: {
      outDir,
      emptyOutDir: true,
      minify: false,
      ssr: entry,
      rolldownOptions: {
        external: [/^cloudflare:/],
        output: { entryFileNames: entryFileName },
      },
    },
    ssr: {
      target: "webworker",
      noExternal: true,
    },
  });
  const chunks = (Array.isArray(result) ? result : [result]).flatMap((item) =>
    "output" in item ? item.output : [],
  );
  const chunk = chunks.find((item) => item.type === "chunk" && item.isEntry);
  if (chunk?.type !== "chunk") {
    throw new Error(`Missing entry chunk for ${entry}`);
  }
  return chunk;
}
