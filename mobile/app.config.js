/** app.json, plus the Firebase file for phone notifications. That file is kept on expo.dev, never in this repository. */
module.exports = ({ config }) => ({
  ...config,
  android: { ...config.android, ...(process.env.GOOGLE_SERVICES_JSON ? { googleServicesFile: process.env.GOOGLE_SERVICES_JSON } : {}) },
});
