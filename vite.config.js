import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        // Put Three.js in its own file. Our game code changes often, Three.js doesn't,
        // so browsers can keep the big Three.js file cached between updates.
        codeSplitting: {
          groups: [{ name: 'three', test: /node_modules[\\/]three/ }],
        },
      },
    },
    // Three.js alone is ~530 kB minified (~130 kB gzipped). That's expected,
    // so raise the warning limit just above it instead of being warned every build.
    chunkSizeWarningLimit: 700,
  },
});
