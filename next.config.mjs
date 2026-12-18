const config = {
  outputFileTracingExcludes: {
    "/*": ["./.voix/**", "./tools/voice/node_modules/**"],
  },
  serverExternalPackages: ["@react-pdf/renderer"],
  devIndicators: false,
};
export default config;
