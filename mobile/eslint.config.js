const expo = require("eslint-config-expo/flat");

module.exports = [
  ...expo,
  {
    ignores: ["node_modules/**"],
  },
  {
    settings: {
      "import/resolver": {
        "babel-module": {
          alias: {
            "@shared": "../shared",
          },
        },
      },
    },
  },
];
