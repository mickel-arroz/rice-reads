// `preinstall` guard: aborts any install not run by pnpm so npm or Yarn never
// touch node_modules or write a second lockfile. Dependency-free on purpose: it
// runs before anything is installed.
const userAgent = process.env.npm_config_user_agent ?? "";

if (!userAgent.startsWith("pnpm/")) {
  const manager = userAgent.split("/")[0] || "an unknown package manager";
  console.error(
    `\nThis repository only allows pnpm, but the install was run with ${manager}.\n` +
      "Use `pnpm install` instead (see AGENTS.md).\n",
  );
  process.exit(1);
}
