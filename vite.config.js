import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  // Clerk's Vercel Marketplace integration provisions NEXT_PUBLIC_* keys.
  // Expose that public namespace to the Vite bundle alongside VITE_*.
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
  build: {
    rollupOptions: {
      input: {
        main: resolve(process.cwd(), "index.html"),
        about: resolve(process.cwd(), "about.html"),
        services: resolve(process.cwd(), "services.html"),
        projects: resolve(process.cwd(), "projects.html"),
        project: resolve(process.cwd(), "project.html"),
        admin: resolve(process.cwd(), "admin.html"),
      },
    },
  },
});
