const config = {
  output: 'standalone',
  devIndicators: false,
  experimental: { proxyClientMaxBodySize: '90mb' },
  async rewrites() {
    const api = new URL(process.env.LUMINO_API_URL || 'http://127.0.0.1:4000').origin;
    return [{ source: '/api/v1/:path*', destination: `${api}/api/v1/:path*` }];
  },
  // Isolate browser-test builds from the active dev server.
  ...(process.env.LUMINO_TEST_DIST_DIR && { distDir: process.env.LUMINO_TEST_DIST_DIR }),
};

export default config;
