// Bundles src/ with Bun and inlines it into a single self-contained dist/index.html.

import { mkdir } from "node:fs/promises";

export async function build(): Promise<string> {
  const result = await Bun.build({
    entrypoints: ["./src/main.ts"],
    target: "browser",
    format: "esm",
    minify: false, // keep the output readable
  });
  if (!result.success) {
    for (const log of result.logs) console.error(log);
    throw new Error("Build failed");
  }
  const js = await result.outputs[0]!.text();
  const template = await Bun.file("./index.html").text();
  // Escape any "</script" in the bundle so it can't close the tag early.
  const safe = js.replace(/<\/script/gi, "<\\/script");
  const html = template.replace("<!-- BUNDLE -->", () => `<script type="module">\n${safe}</script>`);
  await mkdir("./dist", { recursive: true });
  await Bun.write("./dist/index.html", html);
  return html;
}

if (import.meta.main) {
  const html = await build();
  console.log(`Built dist/index.html (${(html.length / 1024).toFixed(1)} KB)`);
}
