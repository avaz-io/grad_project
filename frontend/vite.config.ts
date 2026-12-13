import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Docker on Windows does not pass file-change events from the host into
    // the container, so Vite polls the mounted files to hot-reload changes.
    watch: { usePolling: true },
  },
});
