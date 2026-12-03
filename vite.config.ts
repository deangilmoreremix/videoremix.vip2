import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const devServerPort = 5173;
  const codespacesForwardingDomain = process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN;
  const codespaceName = process.env.CODESPACE_NAME;
  const isCodespaces = Boolean(codespacesForwardingDomain && codespaceName);

  return {
    plugins: [
      react({
        jsxRuntime: "automatic"
      }),
      // Bundle analyzer (run with: npm run build -- --analyze)
      mode === 'analyze' && visualizer({
        filename: './dist/bundle-stats.html',
        open: true,
        gzipSize: true,
      }),
    ].filter(Boolean),
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-router-dom',
        'lucide-react',
        'framer-motion',
        'react-intersection-observer',
        'react-helmet-async',
        '@supabase/supabase-js'
      ],
    },
    build: {
      target: 'esnext',
      // Chunking is deliberately minimal (see manualChunks below): only React,
      // framer-motion and lucide are pinned. Splitting React-dependent libraries
      // into many chunks caused module load-order problems before.
      rollupOptions: {
        output: {
          // React gets its own chunk. Without it Rollup parks React inside whichever
          // library chunk imports it first (it was inside "framer-motion"), so the
          // entry preloaded the whole animation library just to get React.
          // framer-motion then loads only where something uses it.
          manualChunks: (id) => {
            if (!id.includes('node_modules')) return;
            if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react-vendor';
            if (id.includes('framer-motion') || id.includes('/motion-dom/') || id.includes('/motion-utils/')) return 'framer-motion';
            if (id.includes('lucide-react')) return 'lucide';
          }
        }
      },
      sourcemap: true,
      assetsDir: 'assets',
      manifest: true,
    },
    server: {
      host: '0.0.0.0',
      port: 8080,
      strictPort: true, // Use fixed port for easier Codespaces port forwarding
      // Allow LAN IPs for local network access (e.g. 192.168.1.94)
      allowedHosts: [
        '.app.github.dev',
        'localhost',
        /^192\.168\.\d+\.\d+$/,
        /^10\.\d+\.\d+\.\d+$/,
      ],
      watch: {
        usePolling: false,
        ignored: ['**/node_modules/**', '**/dist/**', '**/supabase/functions/**'],
      },
      // Configure HMR for GitHub Codespaces; default (no config) for localhost/LAN
      ...(isCodespaces
        ? { hmr: { clientPort: 443, protocol: 'wss' } }
        : {}),
      // Proxy all Supabase cloud calls to local instance
      proxy: {
        '^https://bzxohkrxcwodllketcpz.supabase.co': {
          target: 'http://127.0.0.1:54321',
          changeOrigin: true,
          rewrite: (path) => path.replace('^https://bzxohkrxcwodllketcpz.supabase.co', ''),
        },
        '^/functions': {
          target: 'http://127.0.0.1:54321',
          changeOrigin: true,
        },
      },
    },
    resolve: {
      dedupe: [
        'react',
        'react-dom',
        'react-router-dom',
        'react-helmet-async',
        'framer-motion',
        'lucide-react'
      ],
      alias: {
        '@': '/src',
      },
    },
    envPrefix: 'VITE_',
  };
});
