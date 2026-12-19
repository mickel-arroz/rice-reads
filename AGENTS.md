# AGENTS.md

## Gestor de paquetes: solo pnpm

Este repo usa **exclusivamente pnpm** (versión fijada en `packageManager` de `package.json`). Mezclar gestores corrompe `node_modules` y el lockfile.

- Instalar: `pnpm install` / `pnpm add <pkg>` / `pnpm add -D <pkg>`. Nunca `npm install`, `npm i` ni `yarn`.
- Ejecutar binarios: `pnpm exec <bin>` o `pnpm <script>`. Nunca `npx`.
- Ejecutar paquetes sin instalarlos: `pnpm dlx <pkg>` (p. ej. `pnpm dlx shadcn@latest add button`).
- Crear proyectos: `pnpm create <starter>` (p. ej. `pnpm create next-app`).
- El único lockfile es `pnpm-lock.yaml`. Si aparece `package-lock.json` o `yarn.lock`, se borra; no se commitea.
- Las dependencias con scripts de instalación (p. ej. `sharp`) se autorizan explícitamente en la configuración de pnpm, no desactivando la protección.

## Flujo de trabajo con las skills de Matt Pocock

Aplica al usar `to-spec`, `to-tickets`, `implement-spec`, `implement`, `triage` y afines.

1. **Nunca trabajar directamente en `main`.** Todo el código va en una rama `feature/<nombre>` creada desde `main`.
2. **Issues primero.** La spec y sus tickets existen como issues de GitHub (con sub-issues y bloqueos nativos) antes de implementar.
3. **Una spec = una rama de integración = un PR.** Una spec se implementa entera con `/implement-spec` sobre una sola rama de integración `feature/<nombre>`, sin pausas entre tickets: los implementadores trabajan en worktrees propios a partir de esa rama y sus cambios se mergean en ella.
4. **El PR va contra `main`.** Se abre como borrador tras el primer merge en la rama de integración, con `Closes #<n>` para la spec y cada ticket, y se marca listo para revisión al terminar el `/code-review` final.
5. **Los issues se cierran con el merge del PR**, por sus referencias de cierre. No se cierran a mano antes.
6. **Nunca mergear el PR:** eso lo decide el usuario.
7. **Pasos que solo puede hacer el usuario** (credenciales, paneles externos, verificación manual de OAuth o deploy): no detienen el trabajo. Se implementa y se prueba contra los adaptadores falsos o mock, y lo pendiente se lista en la descripción del PR como checklist para el usuario.
8. Un ticket suelto fuera de una spec se implementa con `/implement` en su propia rama `feature/<nombre>` y su propio PR contra `main`, con las mismas reglas 4 a 7.
9. Los worktrees también usan solo pnpm.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `mickel-arroz/rice-reads`, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels are used as-is: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
