const { channel } = require('./channel.cjs')

module.exports = ({ config }) => {
  if (channel === 'community') return config
  // No collision with the existing internal APK. Reserve production identity for release.
  return {
    ...config,
    name: '银盐手册 · Play 内测',
    scheme: 'filmwiki-play-test',
    android: { ...config.android, package: 'studio.filmwiki.mobile.playtest' },
  }
}
