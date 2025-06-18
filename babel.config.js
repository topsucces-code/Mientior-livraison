module.exports = function(api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      // Plugin transform-runtime temporairement désactivé pour éviter les erreurs
      // ['@babel/plugin-transform-runtime', {
      //   helpers: true,
      //   regenerator: true,
      // }],
      'react-native-reanimated/plugin',
    ],
  };
};