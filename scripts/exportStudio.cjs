// From project root: node scripts/exportStudio.cjs [--frames] [L09 F1-127 ...]
// Requires Playwright Chromium. Brama keeps its original four master images.
const { chromium } = require("playwright"),
  fs = require("node:fs"),
  path = require("node:path");
async function main() {
  const { createServer } = await import("vite");
  const args = process.argv.slice(2),
    frames = args.includes("--frames"),
    requested = args.filter((s) => !s.startsWith("--"));
  const server = await createServer({
    configFile: false,
    server: { host: "127.0.0.1", port: 5193 },
    appType: "custom",
    resolve: { alias: { "@": path.resolve("src") } },
  });
  server.middlewares.use((req, res, next) => {
    if (req.url !== "/") return next();
    res.setHeader("Content-Type", "text/html");
    res.end("<!doctype html><body></body>");
  });
  await server.listen();
  let browser;
  try {
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH || undefined,
      args: ["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"],
    });
    const page = await browser.newPage();
    await page.goto(server.resolvedUrls.local[0]);
    await page.evaluate(async (f) => {
      await import("/scripts/sectionRender.ts");
      if (f) await import("/scripts/studioRender.ts");
    }, frames);
    const dir = "public/studio/",
      file = "src/game/studioPins.json";
    fs.mkdirSync(dir, { recursive: true });
    const pins = requested.length
      ? JSON.parse(fs.readFileSync(file, "utf8"))
      : {};
    const all = await page.evaluate(() => window.ids);
    for (const id of requested.length ? requested : all) {
      if (!all.includes(id)) throw Error(id);
      const { svg, coords } = await page.evaluate((k) => window.section(k), id);
      if (coords.length !== 3 || svg.length < 5000 || svg.includes("NaN"))
        throw Error("Invalid section " + id);
      fs.writeFileSync(dir + id + ".svg", svg);
      pins[id] = coords;
      if (frames && id === "L09") {
        // Keep the published Cycles camera frames on WebGL re-exports.
        for (const n of [1, 2, 3]) {
          fs.copyFileSync(
            "production/live/L09/optics/L09_Optics_0" + n + ".webp",
            dir + "L09-" + n + ".webp",
          );
        }
      } else if (frames && id !== "BRAMA") {
        const images = await page.evaluate((k) => window.render(k), id);
        images.forEach((data, i) =>
          fs.writeFileSync(
            dir + id + "-" + (i + 1) + ".webp",
            Buffer.from(data, "base64"),
          ),
        );
      }
      console.log(id, svg.length);
    }
    fs.writeFileSync(file, JSON.stringify(pins));
  } finally {
    await browser?.close();
    await server.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
