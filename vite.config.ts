import { defineConfig } from "vite";
import { readFileSync } from "node:fs";

const [owner, repo] = (process.env.GITHUB_REPOSITORY ?? "").split("/");
const project =
  process.env.GITHUB_ACTIONS === "true" &&
  repo &&
  repo.toLowerCase() !== owner.toLowerCase() + ".github.io";

export default defineConfig({
  base: project ? "/" + repo + "/" : "/",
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
