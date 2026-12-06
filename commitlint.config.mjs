const config = {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "scope-enum": [
      1,
      "always",
      [
        "ui",
        "content",
        "i18n",
        "events",
        "blog",
        "projects",
        "team",
        "tracks",
        "deps",
        "ci",
        "docs",
        "brand",
      ],
    ],
  },
};

export default config;
