import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vitest/config";

const projectRoot = fs.realpathSync(process.cwd());

export default defineConfig({
  root: projectRoot,
  resolve: {
    alias: {
      "@": path.resolve(projectRoot, "src"),
      "@shared": path.resolve(projectRoot, "shared"),
    },
  },
  test: {
    environment: "node",
    pool: "threads",
    include: ["tests/**/*.test.ts"],
  },
});
