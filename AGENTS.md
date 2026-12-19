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

Aplica al usar `to-spec`, `to-tickets`, `triage`, `implement` y afines.

1. **Nunca trabajar directamente en `main`.** Toda implementación va en una rama `feature/<nombre>` creada desde `main`.
2. **Una rama por grupo de issues relacionados.** La rama abarca todos los issues relacionados; si son pocos, todos los issues del spec.
3. **Issues primero.** Los tickets se crean como issues de GitHub antes de implementar.
4. **El PR se abre después de subir el primer ticket implementado**, y su descripción lista todos los issues que cubre la rama.
5. **Cerrar issues por ticket, no por PR.** Un issue se cierra solo cuando el usuario confirma que ese ticket, ya implementado y subido al PR, está listo. No se espera a que el PR se mergee, porque un PR puede cubrir varios issues.
6. Nunca mergear el PR: eso lo decide el usuario.
7. **Todo PR va contra `main`.** Cuando una rama depende de otra, la dependiente se crea desde `main` solo después de que se mergee el PR de la que la bloquea; nunca se ramifica desde otra rama `feature/*`. Cada issue indica su rama y qué ramas la bloquean.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `mickel-arroz/rice-reads`, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels are used as-is: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
