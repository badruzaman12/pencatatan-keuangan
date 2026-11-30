import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const classicWebViewScript = {
  name: 'classic-webview-script',
  apply: 'build',
  transformIndexHtml(html, context) {
    if (!context.bundle) return html;
    return html.replace(
      /<script type="module" crossorigin src="([^"]+)"><\/script>/g,
      '<script defer src="$1"></script>'
    );
  }
};

export default defineConfig({
  base: './',
  plugins: [react(), classicWebViewScript],
  build: {
    target: 'es2020',
    modulePreload: false,
    rollupOptions: {
      output: {
        format: 'iife',
        name: 'RuangUangApp',
        inlineDynamicImports: true
      }
    }
  }
});
