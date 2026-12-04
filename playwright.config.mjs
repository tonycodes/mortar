import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/browser",
  workers: 4,
  // Files are shared between workers, not tests: specs that start a fixture
  // server (useFixtureServer) start it once per worker in beforeAll. The
  // catalogue sweep in components.spec.mjs opts in to parallel tests itself.
  retries: 0,
  // CI sets MORTAR_MAX_FAILURES=1 on pull requests so a failing run stops at
  // its first failure instead of finishing the suite. 0 means no limit.
  maxFailures: Number(process.env.MORTAR_MAX_FAILURES ?? 0),
  forbidOnly: !!process.env.CI,
  reporter: [
    ["list"],
    ["html", { open: "never" }],
    ["./tests/support/contract-reporter.mjs"],
  ],
  timeout: 30000,
  // The DataGrid performance budgets time scroll frames, so that spec runs on
  // its own once every other browser test has finished, instead of sharing
  // the machine's CPU with up to three other workers. `--no-deps` runs it
  // alone locally: npx playwright test --project performance --no-deps
  projects: [
    {
      name: "browser",
      testIgnore: /data-grid-performance\.spec\.mjs$/,
    },
    {
      name: "performance",
      testMatch: /data-grid-performance\.spec\.mjs$/,
      dependencies: ["browser"],
    },
  ],
  use: {
    reducedMotion: "reduce",
    screenshot: "on",
    trace: "retain-on-failure",
    baseURL: "http://127.0.0.1:4340",
    launchOptions: process.env.UI_TEST_CHROME
      ? { executablePath: process.env.UI_TEST_CHROME }
      : {},
  },
  // Tests run against a production playground build. Locally each run rebuilds
  // it from the working tree. CI builds it once in `npm run check` and sets
  // MORTAR_PLAYGROUND_PREBUILT=1 so the browser and visual suites serve that
  // same playground-dist instead of rebuilding it.
  webServer: {
    command: `${
      process.env.MORTAR_PLAYGROUND_PREBUILT === "1"
        ? "test -f playground-dist/index.html"
        : "npm run build:playground"
    } && npx vite preview --host 127.0.0.1 --port 4340 --strictPort`,
    url: "http://127.0.0.1:4340",
    reuseExistingServer: false,
  },
});
