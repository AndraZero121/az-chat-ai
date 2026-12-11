import nextVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = [
  ...nextVitals,
  {
    ignores: [
      ".agents/**",
      ".claude/**",
      ".gemini/**",
      ".hermes/**",
      ".kiro/**",
      ".opencode/**",
      "skills/**",
    ],
  },
];

export default eslintConfig;
