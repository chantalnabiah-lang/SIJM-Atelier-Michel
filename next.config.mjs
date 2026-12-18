const config = {
  outputFileTracingIncludes: { "/api/*": ["./public/michel.png"] },
  outputFileTracingExcludes: {
    "/*": ["./.voix/**", "./tools/voice/node_modules/**"],
  },
  serverExternalPackages: ["@react-pdf/renderer"],
  devIndicators: false,
};
export default config;
