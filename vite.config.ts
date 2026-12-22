import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  base: "/GoogleKeep/",
  plugins: [react(), tailwind()],
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    environment: "jsdom",
    coverage: {
      include: [
        "src/teamModel.ts",
        "src/tripModel.ts",
        "src/model.ts",
        "src/store.ts",
        "src/merge.ts",
        "src/session.ts",
      ],
    },
  },
});
