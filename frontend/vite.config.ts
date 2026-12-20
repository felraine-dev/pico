import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  plugins: [react(), tailwind()],
  resolve: {
    alias: {
      "@": decodeURIComponent(
        new URL("./src", import.meta.url).pathname,
      ).replace(/^\/(\w:)/, "$1"),
    },
  },
  server: { strictPort: true },
});
