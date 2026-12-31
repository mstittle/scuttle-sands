// Dev server: rebuilds on every page load so a browser refresh shows your latest edits.

import { build } from "./build";

const port = Number(process.env.PORT ?? 5173);

Bun.serve({
  port,
  async fetch() {
    try {
      return new Response(await build(), { headers: { "content-type": "text/html; charset=utf-8" } });
    } catch (err) {
      return new Response(`<pre>${String(err)}</pre>`, { status: 500, headers: { "content-type": "text/html" } });
    }
  },
});

console.log(`Scuttle Sands dev server: http://localhost:${port}`);
