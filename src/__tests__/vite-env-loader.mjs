import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

export async function resolve(specifier, context, nextResolve) {
  if (
    (specifier.startsWith("./") || specifier.startsWith("../")) &&
    context.parentURL?.includes("/src/") &&
    !/\.[a-zA-Z0-9]+(\?.*)?$/.test(specifier)
  ) {
    const [pathPart, queryPart] = specifier.split("?");
    const withExt = queryPart ? `${pathPart}.js?${queryPart}` : `${pathPart}.js`;
    return nextResolve(withExt, context);
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.includes("/src/db/apiClient.js")) {
    const cleanUrl = url.split("?")[0];
    const source = await readFile(fileURLToPath(cleanUrl), "utf8");
    const patched = source.replaceAll(
      "import.meta.env",
      "(globalThis.__TEST_VITE_ENV__ ?? {})"
    );
    return {
      format: "module",
      shortCircuit: true,
      source: patched,
    };
  }
  return nextLoad(url, context);
}
