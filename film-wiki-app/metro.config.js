const { getDefaultConfig } = require('expo/metro-config')
const config = getDefaultConfig(__dirname)
config.resolver.resolveRequest = require('./channel.cjs').resolveEdition
config.resolver.assetExts.push('db', 'wasm')
config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
  res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp')
  middleware(req, res, next)
}
module.exports = config
