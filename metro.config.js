const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Configuration simplifiée pour éviter les problèmes de résolution
config.resolver.platforms = ['ios', 'android', 'native', 'web'];

// Extensions supportées - Ajouter TypeScript en priorité
config.resolver.sourceExts = ['ts', 'tsx', ...config.resolver.sourceExts];

module.exports = config;
