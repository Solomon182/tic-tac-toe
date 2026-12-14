import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        environment: "jsdom",
        include: ["tests/**/*.test.js"],
        coverage: {
            provider: "v8",
            reporter: ["text", "html", "lcov"],
            include: ["app.js", "environment-banner.js"],
            exclude: ["tests/**", "node_modules/**"]
        }
    }
});