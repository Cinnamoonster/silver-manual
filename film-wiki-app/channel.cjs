const path = require('node:path')
const fs = require('node:fs')
const channel = process.env.SILVER_CHANNEL || 'community'
if (!['community', 'play', 'play-preview'].includes(channel)) {
  throw new Error('Unknown SILVER_CHANNEL: ' + channel)
}
const entry =
  channel === 'community'
    ? null
    : path.join(__dirname, 'play', channel === 'play-preview' ? 'preview.tsx' : 'index.tsx')
if (entry && !fs.existsSync(entry)) {
  throw new Error('Missing distribution checkout for ' + channel)
}

function resolveEdition(context, name, platform) {
  if (
    entry &&
    (name === '../edition' || name === './src/edition') &&
    path.resolve(path.dirname(context.originModulePath), name) === path.join(__dirname, 'src', 'edition')
  ) {
    if (channel === 'play-preview' && platform !== 'web') {
      throw new Error('The preview is web only')
    }
    if (channel === 'play' && platform !== 'android') {
      throw new Error('The Play edition requires Android')
    }
    return { type: 'sourceFile', filePath: entry }
  }
  return context.resolveRequest(context, name, platform)
}
module.exports = { channel, resolveEdition }
