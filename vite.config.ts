import { defineConfig } from "vite";

// `base: "./"` keeps every asset path relative, so the same build works on GitHub Pages
// (served under /specstarter/) and from any other host or sub-folder.
export default defineConfig({
  base: "./",
  build: {
    target: "es2022",
    sourcemap: true,
  },
});
