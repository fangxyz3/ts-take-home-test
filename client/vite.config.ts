import deno from "@deno/vite-plugin";
import { Port } from "../lib/utils/index.ts";
import react from "@vitejs/plugin-react";
import { defineConfig, searchForWorkspaceRoot } from "vite";
import process from "node:process";

const env = {
  clientPort: Port.parse(Deno.env.get("CLIENT_PORT")),
  servereBaseUrl: String(Deno.env.get("SERVER_BASE_URL")),
  serverPort: Port.parse(Deno.env.get("SERVER_PORT")),
};

export default defineConfig({
  root: "./src",
  build: {
    outDir: "./dist",
    emptyOutDir: true,
  },
  plugins: [react({ strictMode: false }), deno()],
  server: {
    port: env.clientPort,
    fs: {
      allow: [searchForWorkspaceRoot(process.cwd()), "../../node_modules"],
    },
    proxy: {
      "/api": {
        target: `${env.servereBaseUrl}:${env.serverPort}`,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
        // Only proxy actual API endpoints, not TypeScript module files
        bypass(req) {
          // Don't proxy requests for .ts, .tsx, .js, .jsx files (these are frontend modules)
          if (req.url && /\.(ts|tsx|js|jsx|mjs|cjs)(\?.*)?$/.test(req.url)) {
            return req.url;
          }
          return null; // Let proxy handle it
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
  },
});
