/**
 * `pg`에 넘길 접속 설정 (flameware/investmentdiary#587). `db/index.ts`의 Pool, `drizzle.config.ts`, `scripts/db-migrate.ts`가 같이 쓴다. investmentdiary에서 그대로 가져왔다.
 *
 * 왜 URL을 고치는가: `pg`는 접속 문자열의 `sslmode`로 `ssl` 설정을 새로 만들고, 그것이 따로 넘긴
 * `ssl: { ca }`를 **덮어쓴다**. 그러면 자체 서명 CA(flameware/investmentdiary#580)를 모르는 채 검증하다
 * `UNABLE_TO_VERIFY_LEAF_SIGNATURE`로 실패한다.
 * 그래서 CA가 있으면 TLS 관련 쿼리 파라미터를 지우고 `ssl`을 우리가 정한다. `rejectUnauthorized` +
 * `checkServerIdentity`(아래)로 verify-full과 같은 수준이다.
 *
 * CA가 없거나 URL이 비면(generate는 URL 없이 돈다) 그대로 둔다 — 로컬 PGlite(TLS 없음)나 공인 CA 서버가 그 경우다.
 *
 * 왜 `checkServerIdentity`를 직접 주는가: 서버 주소가 IP라 `pg`는 SNI(`servername`)를 넣지 않는다. 그러면 인증서를
 * **무엇과** 비교할지는 런타임 몫인데, Bun 1.3.14는 `localhost`와 비교해 `Host: localhost. is not cert's CN: <IP>`로
 * 실패했다(apt-finder의 Lightsail 전환, flameware/apt-finder#112). Node 24는 통과하지만 Bun 1.3.8은 호스트 검증을
 * 아예 건너뛰었다 — 런타임에 맡기면 실패하거나 조용히 약해진다. 비교 대상을 URL의 호스트로 못 박는다.
 */
import { checkServerIdentity, type PeerCertificate } from "node:tls"

const TLS_PARAMS = [
  "sslmode",
  "sslrootcert",
  "sslcert",
  "sslkey",
  "ssl",
] as const

export type PgConnection = {
  connectionString: string
  ssl?: {
    ca: string
    rejectUnauthorized: true
    checkServerIdentity: (
      host: string,
      cert: PeerCertificate
    ) => Error | undefined
  }
}

export function pgConnection(
  url: string,
  ca: string | undefined
): PgConnection {
  if (!ca || !url) return { connectionString: url }
  const parsed = new URL(url)
  for (const name of TLS_PARAMS) parsed.searchParams.delete(name)
  const host = parsed.hostname
  return {
    connectionString: parsed.toString(),
    ssl: {
      ca,
      rejectUnauthorized: true,
      checkServerIdentity: (_runtimeHost, cert) =>
        checkServerIdentity(host, cert),
    },
  }
}
