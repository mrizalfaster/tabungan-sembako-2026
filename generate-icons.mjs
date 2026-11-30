import { Resvg } from "@resvg/resvg-js";
import fs from "node:fs";

const svg = fs.readFileSync("public/logo-sembako.svg", "utf8");

for (const size of [192, 512]) {
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: size },
  });
  const pngBuffer = resvg.render().asPng();
  fs.writeFileSync(`public/icon-${size}.png`, pngBuffer);
  console.log(`Berhasil membuat public/icon-${size}.png`);
}
