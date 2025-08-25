const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function (app) {
  // Proxy for NPI Registry API: requests to /api/npi/* will go to https://npiregistry.cms.hhs.gov/api/*
  app.use(
    '/api/npi',
    createProxyMiddleware({
      target: 'https://npiregistry.cms.hhs.gov',
      changeOrigin: true,
      pathRewrite: { '^/api/npi': '/api' },
    })
  );

  // Proxy for Nominatim geocoding: requests to /api/geocode/* will go to https://nominatim.openstreetmap.org/*
  app.use(
    '/api/geocode',
    createProxyMiddleware({
      target: 'https://nominatim.openstreetmap.org',
      changeOrigin: true,
      pathRewrite: { '^/api/geocode': '' },
    })
  );
};