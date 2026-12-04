import { defineConfig } from "@playwright/test";

// Uses the installed Chrome. Run `npm run build` first.
export default defineConfig({
  testDir: "tests/browser",
  use: { baseURL: "http://localhost:3200", channel: "chrome", viewport: { width: 390, height: 844 } },
  webServer: { command: "npx next start -p 3200", url: "http://localhost:3200", reuseExistingServer: false, env: { GEMINI_API_KEY: "" } },
});
