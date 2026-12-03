import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    // Node 25+ ships a global localStorage that is undefined without
    // --localstorage-file and hides jsdom's; turn it off in test workers.
    execArgv: ["--no-experimental-webstorage"],
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
