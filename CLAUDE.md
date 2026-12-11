## 언어

이 프로젝트에서는 사용자에게 보내는 모든 회신과 출력을 한국어로 쓴다.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `flameware/resource-tracker` (via the `gh` CLI). See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project

자원 트래커: 투자 대상을 원재료(자원) 단위로 공부하고 추적하는 개인용 웹 서비스. 용어는 `GLOSSARY.md`, 구조 결정은 `docs/adr/`(특히 [0001](docs/adr/0001-vercel-app-on-shared-postgres-vm.md): 앱·수집기는 Vercel icn1, DB는 investmentdiary와 함께 쓰는 Lightsail Postgres VM).

- **스택**: Next.js (App Router) + TypeScript strict, shadcn/ui (base `ui-sdk`) + Tailwind v4, Drizzle ORM + `pg`, Vitest, npm. 루트에 `src/` 없이 `app/`, `components/`, `lib/`, `db/`를 두고 `@/*`는 루트를 가리킨다.
- **DB**: 접속은 반드시 `db/connection.ts`의 `pgConnection`을 거친다(자체 서명 CA). 핸들은 `getDb()`로 늦게 만든다 — 모듈 최상위에서 `DATABASE_URL`을 요구하지 않는다. 마이그레이션 적용은 `drizzle-kit migrate`가 아니라 `npm run db:migrate`.

| 명령 | 하는 일 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm run db:dev` | 로컬 PGlite(127.0.0.1:54329) |
| `npm run db:generate` | `db/schema.ts`에서 `drizzle/` 마이그레이션 생성 |
| `npm run db:migrate` | `DATABASE_URL`에 마이그레이션 적용 (`.env.local` 읽음) |
| `npm test` | Vitest |
| `npm run lint` / `npm run typecheck` | ESLint / `tsc --noEmit` |
