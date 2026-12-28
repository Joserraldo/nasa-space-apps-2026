/** Same as playwright.config.ts but headless, for background runs that must not open windows. */
import base from "../playwright.config";
import { defineConfig } from "@playwright/test";

export default defineConfig({ ...base, testDir: "../tests/visual", use: { ...base.use, headless: true } });
