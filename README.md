# 자원 트래커

투자 대상을 종목이 아닌 원재료(자원) 단위로 공부하고 추적하는 개인용 웹 서비스. 주기율표가 홈이다.

```bash
cp .env.example .env.local
npm install
npm run db:dev      # 다른 터미널: 로컬 PGlite
npm run db:migrate
npm run dev
```

용어는 [GLOSSARY.md](GLOSSARY.md), 구조 결정은 [docs/adr/](docs/adr/), 작업 규칙은 [CLAUDE.md](CLAUDE.md).
