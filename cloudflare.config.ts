import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "disksteward-website",
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["nodejs_compat"],
    domains: ["disksteward.randomutils.top"],
  },
});
