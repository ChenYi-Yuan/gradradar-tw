import { defineConfig } from "vite";
import { readFileSync } from "node:fs";

import { base } from "./base.mjs";
export default defineConfig({
  base,
  build: { target: "es2022" },
  plugins: [
    {
      name: "static-admissions",
      apply: "build",
      buildStart() {
        for (const fileName of [
          "data/programs.json",
          "data/admissions-status.json",
        ])
          this.emitFile({
            type: "asset",
            fileName,
            source: readFileSync(fileName),
          });
      },
    },
  ],
});
