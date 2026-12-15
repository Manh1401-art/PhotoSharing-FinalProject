import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
const { CODESPACE_NAME, GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN } =
  process.env;
const domain = GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN || "app.github.dev";
export default defineConfig({
  plugins: [react()],
  server: {
    watch: { ignored: ["**/.photo-sharing-manh/**", "**/server/images/**"] },
    allowedHosts: CODESPACE_NAME ? [`${CODESPACE_NAME}-3000.${domain}`] : [],
    fs: {
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem}",
        "**/.git/**",
        "**/server/**",
        "**/.photo-sharing-manh/**",
      ],
    },
  },
});
