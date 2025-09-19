# Repository Guidelines

## Project Structure & Module Organization
The library source lives in `src`, with UI primitives under `src/components` and hook utilities under `src/hooks`. Export surface area is managed through `src/index.ts`; re-export new modules there when you add features. Integration specs live in `tests/integration`, and shared helpers belong beside the features they support. `docs/` contains the design and testing guides referenced in `README.md`, `examples/` holds runnable demos, and `dist/` is generated output—never edit it by hand.

## Build, Test, and Development Commands
- `pnpm install`: install dependencies for the workspace.
- `pnpm dev`: run `rslib` in watch mode to rebuild on source changes.
- `pnpm build`: produce the distributable bundle in `dist/` via `rslib`.
- `pnpm test`: launch Vitest in UI mode for interactive runs.
- `pnpm test:run` / `pnpm test:coverage`: execute the Vitest suite headlessly, optionally with coverage; both power the pre-push and release checks.

## Coding Style & Naming Conventions
TypeScript is mandatory for library code. Biome enforces formatting—run `pnpm exec biome check` (or `... format`) before sending changes—and keep the default two-space indentation, 80-character line width, single quotes in TS, and double quotes in JSX. Use PascalCase for components, camelCase for hooks and helpers, and suffix hook files with `.ts`/`.tsx` to match existing patterns. Place shared types in the module that owns them and re-export via index barrels when needed.

## Testing Guidelines
Vitest with `@testing-library/react` and the happy-dom environment powers the suite. Follow the existing naming convention (`FeatureName.test.tsx`) and place new specs in `tests/integration` unless you have a compelling unit-level case. Exercise user-facing behavior over implementation details, stub network work via utilities, and keep coverage above the current baseline produced by `pnpm test:coverage`.

## Commit & Pull Request Guidelines
Commits follow Conventional Commits (`feat:`, `fix:`, version tags, etc.); use clear scopes when touching specific areas like `hooks` or `components`. Every PR should summarise the change, link related issues, call out breaking behavior, and include before/after screenshots or a repro snippet for UI-affecting work. Confirm `pnpm test:run` passes locally—`simple-git-hooks` enforces this on push—and note any skipped checks in the PR description.
