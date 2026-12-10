import type { PeerCertificate } from "node:tls"

import { describe, expect, it } from "vitest"

import { pgConnection } from "./connection"

const CA = "-----BEGIN CERTIFICATE-----\nAAA\n-----END CERTIFICATE-----\n"

describe("pgConnection", () => {
  it("CA가 있으면 sslmode를 지우고 ssl을 직접 정한다 — pg가 sslmode로 ca를 덮어쓰지 못하게", () => {
    const conn = pgConnection(
      "postgresql://app:p%40ss@10.0.0.1:5432/app?sslmode=verify-full",
      CA
    )
    expect(conn.connectionString).toBe(
      "postgresql://app:p%40ss@10.0.0.1:5432/app"
    )
    expect(conn.ssl?.ca).toBe(CA)
    expect(conn.ssl?.rejectUnauthorized).toBe(true)
  })

  // Bun 1.3.14는 IP 서버의 인증서를 `localhost`와 비교해 실패했다(flameware/apt-finder#112).
  // 비교 대상은 런타임이 넘기는 이름이 아니라 URL의 호스트여야 한다.
  it("호스트 검증은 URL의 호스트로 한다", () => {
    const conn = pgConnection(
      "postgresql://app:pw@10.0.0.1:5432/app?sslmode=verify-full",
      CA
    )
    const certFor = (ip: string) =>
      ({
        subject: { CN: ip },
        subjectaltname: `IP Address:${ip}`,
      }) as unknown as PeerCertificate
    expect(
      conn.ssl?.checkServerIdentity("localhost", certFor("10.0.0.1"))
    ).toBeUndefined()
    expect(
      conn.ssl?.checkServerIdentity("10.0.0.1", certFor("10.9.9.9"))
    ).toBeInstanceOf(Error)
  })

  it("TLS가 아닌 파라미터는 남긴다", () => {
    const conn = pgConnection(
      "postgresql://a:b@h/db?sslmode=require&sslrootcert=/x&application_name=web",
      CA
    )
    expect(conn.connectionString).toBe(
      "postgresql://a:b@h/db?application_name=web"
    )
  })

  it("CA가 없으면 URL을 건드리지 않는다 (로컬 PGlite)", () => {
    const url = "postgresql://postgres:postgres@127.0.0.1:54329/postgres"
    expect(pgConnection(url, undefined)).toEqual({ connectionString: url })
    expect(pgConnection(url, "")).toEqual({ connectionString: url })
  })

  it("URL이 비어도 던지지 않는다 — db:generate는 DATABASE_URL 없이 돈다", () => {
    expect(pgConnection("", CA)).toEqual({ connectionString: "" })
  })
})
