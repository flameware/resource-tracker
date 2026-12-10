# 앱과 수집기는 Vercel, 데이터는 공용 Postgres VM

PRD 원안은 보유 서버 한 대에 웹 앱, DB, Python 수집기, cron을 모두 올리는 구성이었다. 그런데 그 서버는 investmentdiary와 다른 사이드 프로젝트가 함께 쓰는 PostgreSQL 전용 Lightsail VM(RAM 1GB, 22·5432 포트만 열림)이다. 그래서 웹 앱과 수집기는 Vercel(icn1)에 두고 VM에는 이 앱 전용 DB 하나만 추가한다. 월별 수집은 Python 스크립트 대신 Vercel Cron이 부르는 TypeScript API 라우트로 한다.

## Considered Options

- **앱도 VM에 올림**: 1GB RAM에서 Next.js가 다른 앱들의 DB 성능을 깎고, 80/443 개방과 리버스 프록시, TLS를 새로 운영해야 해서 버렸다.
- **GitHub Actions에서 Python 수집기 실행**: 시간 제한은 넉넉하지만 스키마를 두 언어로 맞춰야 하고, DB 비밀값이 한 곳 더 퍼진다.

## Consequences

- 수집 한 번이 Vercel 함수 제한 시간(60초) 안에 끝나야 한다. 5년치 과거 가격 채우기는 cron이 아니라 별도 일회성 스크립트로 한다.
- DB 연결은 공용 VM의 `max_connections` 50을 나눠 쓴다. 연결 풀 크기는 investmentdiary 수준(max 3)으로 작게 둔다.
- 백업은 VM의 일일 덤프가 새 DB를 자동으로 포함하므로 따로 만들지 않는다.
