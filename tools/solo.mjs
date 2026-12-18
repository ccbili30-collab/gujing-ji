import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const distDir = path.join(root, "dist");
const distHtml = path.join(distDir, "index.html");

if (!fs.existsSync(distHtml)) {
  console.error("dist/index.html not found. Run vite build --mode solo first.");
  process.exit(1);
}

let html = fs.readFileSync(distHtml, "utf8");

// Inline linked stylesheets
html = html.replace(
  /<link\s+[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g,
  (_m, href) => {
    const cssPath = path.join(distDir, href.replace(/^\.\//, ""));
    const css = fs.readFileSync(cssPath, "utf8");
    return `<style>\n${css}\n</style>`;
  },
);

// Inline module scripts
html = html.replace(
  /<script\s+[^>]*type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g,
  (_m, src) => {
    const jsPath = path.join(distDir, src.replace(/^\.\//, ""));
    const js = fs.readFileSync(jsPath, "utf8");
    // Avoid accidental </script> termination inside bundled strings
    const safeJs = js.replace(/<\/script>/gi, "<\\/script>");
    return `<script type="module">\n${safeJs}\n</script>`;
  },
);

const docsDir = path.join(root, "docs");
fs.mkdirSync(docsDir, { recursive: true });
const outDocs = path.join(docsDir, "index.html");
fs.writeFileSync(path.join(docsDir, ".nojekyll"), "", "utf8");
const outNamed = path.join(root, "古镜记-长乐坡夜宿.html");
fs.writeFileSync(outDocs, html, "utf8");
fs.writeFileSync(outNamed, html, "utf8");

const kb = (Buffer.byteLength(html, "utf8") / 1024).toFixed(1);
console.log(`Built single-file HTML: ${outNamed} & ${outDocs} (${kb} KB)`);
