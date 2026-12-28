// Run with node scripts/brand.mjs from frontend after editing public/cipher.svg.
// Export outlined lettering and embed the same master leaf in every portable SVG.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";

const output = new URL("../public/brand/", import.meta.url);
await mkdir(output, { recursive: true });
const master = await readFile(
  new URL("../public/cipher.svg", import.meta.url),
  "utf8",
);
const leaf = master.slice(master.indexOf("<defs>"), master.indexOf("</svg>"));
const svg = (
  w,
  h,
  body,
) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Cipher AI">
${body}
</svg>\n`;
// Cipher AI. The outlines are independent of fonts installed on the device.
const text = `<g fill="#FFFFFF" fill-rule="evenodd">
  <path d="M21 7.4H16.4C15.8 5 14 3.8 11.3 3.8C7.3 3.8 5 6.8 5 11C5 15.3 7.3 18.2 11.3 18.2C14 18.2 15.8 17 16.5 14.6H21C20.2 19.3 16.4 22.4 11.2 22.4C4.8 22.4 .3 17.8 .3 11C.3 4.3 4.8-.4 11.2-.4C16.5-.4 20.3 2.7 21 7.4Z"/>
  <circle cx="25.4" cy="1.1" r="2.5"/>
  <path d="M23.2 5.8H27.6V22H23.2Z"/>
  <path d="M30.6 5.8H35V8C36 6.2 37.9 5.4 40.1 5.4C44.4 5.4 47.5 8.7 47.5 13.9C47.5 19.1 44.4 22.4 40.1 22.4C37.9 22.4 36.1 21.5 35 19.9V28H30.6ZM35 13.9C35 16.9 36.6 18.7 39 18.7S43 16.9 43 13.9S41.4 9.1 39 9.1S35 10.9 35 13.9Z"/>
  <path d="M49.6-.5H54V8C55 6.3 56.8 5.4 59 5.4C62.7 5.4 64.9 7.8 64.9 11.9V22H60.5V12.6C60.5 10.4 59.4 9.2 57.4 9.2C55.3 9.2 54 10.6 54 13V22H49.6Z"/>
  <path transform="translate(45.8)" d="M37.7 15.2H25.5C26.3 19.3 31.2 19.9 34.5 17.4L36.9 20C35 21.7 32.5 22.4 29.8 22.4C24.4 22.4 21 18.8 21 13.9C21 9 24.6 5.3 29.5 5.3C35.1 5.3 38.5 9.3 37.7 15.2ZM25.5 12.1H33.5C32.9 7.7 26.1 7.7 25.5 12.1Z"/>
  <path d="M85.6 5.8H90V8.6C91 6.3 92.6 5.4 94.9 5.4L96 5.5V9.9L94 9.7C91.6 9.7 90 11.3 90 13.9V22H85.6Z"/>
  <path fill="#60BFFF" transform="translate(12)" d="M92 22L101 0H105.8L115 22H110L108.2 17.2H98.5L96.7 22ZM100 13.3H106.7L103.3 4.8ZM116.5 0H121V22H116.5Z"/>
</g>`;
const icon = svg(
  164,
  164,
  `<defs>
  <linearGradient id="tile" x2=".7" y2="1"><stop stop-color="#162238"/><stop offset="1" stop-color="#070C17"/></linearGradient>
  <radialGradient id="shade"><stop stop-color="#2563EB" stop-opacity=".16"/><stop offset="1" stop-color="#2563EB" stop-opacity="0"/></radialGradient>
</defs>
<rect x=".5" y=".5" width="163" height="163" rx="35" fill="url(#tile)" stroke="#27354C"/>
<ellipse cx="90" cy="100" rx="73" ry="62" fill="url(#shade)"/>
<g transform="translate(-33 -9)">${leaf}</g>`,
);
const horizontal = svg(
  176,
  40,
  `<g transform="translate(-19.4 -9.1) scale(.32)">${leaf}</g>
<g transform="translate(42 9)">${text}</g>`,
);
await writeFile(new URL("horizontal-dark.svg", output), horizontal);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  // Social crawlers need a static image, even when the site uses animated artwork.
  const font = await readFile(new URL(
    "../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
    import.meta.url,
  ));
  await page.setViewportSize({ width: 1200, height: 630 });
  const ribbons = Array.from({ length: 48 }, (_, i) =>
    `<path d="M-10 ${95 + i * 5} C260 ${180 + i * 12} 190 ${640 - i * 3} 640 ${610 - i * 1.5} S950 ${130 + i * 10} 1210 ${90 + i * 5}"/>`
  ).join("");
  await page.setContent(`
    <style>
      @font-face {font-family:Inter;src:url(data:font/woff2;base64,${font.toString("base64")})}
      body {margin:0;background:radial-gradient(ellipse at bottom,#0a3482,#061632 54%,#02050d);color:white;
        height:100vh;display:grid;place-content:center;justify-items:center;text-align:center}
      .sky {position:absolute;inset:0;z-index:-1}
      p {font:500 46px/1.16 Inter;letter-spacing:-2px;margin:36px 0 66px}
    </style>
    <svg class="sky" width="1200" height="630" fill="none" stroke="#479cff" stroke-opacity=".38">
      ${ribbons}
    </svg>
    <img width="510" src="data:image/svg+xml;base64,${Buffer.from(horizontal).toString("base64")}">
    <p>One AI workspace for<br>research, code and writing.</p>
  `);
  await page.evaluate(() => document.fonts.ready);
  await writeFile(new URL("share.png", output), await page.screenshot());
  for (const [source, name, sizes] of [
    [master, "favicon", [16, 32]],
    [icon, "icon", [180, 192, 512]],
  ]) {
    for (const size of sizes) {
      const data = await page.evaluate(
        async ({ source, size }) => {
          const image = new Image();
          image.src =
            "data:image/svg+xml;charset=utf-8," + encodeURIComponent(source);
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = canvas.height = size;
          const width = (size * image.width) / image.height;
          canvas
            .getContext("2d")
            .drawImage(image, (size - width) / 2, 0, width, size);
          return canvas.toDataURL().split(",")[1];
        },
        { source, size },
      );
      await writeFile(
        new URL(name + "-" + size + ".png", output),
        Buffer.from(data, "base64"),
      );
    }
  }
} finally {
  await browser.close();
}
