const path = require("path");

module.exports = function (api) {
  api.cache(true);
  return {
    // Every element is made by src/i18n, which draws its text in the customer's language.
    presets: [["babel-preset-expo", { jsxImportSource: path.join(__dirname, "src/i18n").replace(/\\/g, "/") }]],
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
