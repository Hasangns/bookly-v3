const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);
// Web yazı tipleri (alt kümelenmiş woff2) varlık olarak paketlensin
config.resolver.assetExts.push('woff2');

module.exports = withNativeWind(config, { input: './global.css' });
