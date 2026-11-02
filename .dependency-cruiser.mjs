/** @type {import("dependency-cruiser").IConfiguration} */
export default {
  forbidden: [
    {
      name: "shared-must-not-depend-on-app",
      severity: "error",
      comment:
        "The documented direction is app → features → shared. Keep shared independent of the app layer.",
      from: { path: "^src/shared" },
      to: { path: "^src/app" },
    },
    {
      name: "shared-must-not-depend-on-features",
      severity: "error",
      comment:
        "The documented direction is app → features → shared. Keep shared independent of feature modules.",
      from: { path: "^src/shared" },
      to: { path: "^src/features" },
    },
    {
      name: "features-must-not-depend-on-app",
      severity: "error",
      comment:
        "Features sit below the app layer; compose them from app instead of importing app code.",
      from: { path: "^src/features" },
      to: { path: "^src/app" },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsConfig: { fileName: "tsconfig.app.json" },
  },
};
