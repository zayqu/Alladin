module.exports = function (api) {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
    plugins: [
      [
        "babel-plugin-module-resolver",
        {
          alias: {
            "@shared": "../shared",
          },
          extensions: [".js", ".jsx", ".json"],
        },
      ],
    ],
  };
};
