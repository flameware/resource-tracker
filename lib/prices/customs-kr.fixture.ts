/**
 * 테스트 전용: 공공데이터포털 "관세청_품목별 국가별 수출입실적(GW)" 응답(2026-12-11 확인)과 같은 모양의 작은 XML.
 * 첫 item은 `year=총계` 합계 행이다. 수출 열과 국가 이름 열은 값만 채운다.
 */

/** [연월(`2024.09`), 국가 코드, 수입금액(USD), 수입량(kg)] */
export type ImportRow = [year: string, country: string, usd: number, kg: number]

function item(fields: Record<string, string | number>): string {
  const body = Object.entries(fields)
    .map(([k, v]) => `<${k}>${v}</${k}>`)
    .join("")
  return `<item>${body}</item>`
}

export function nitemtradeXml(rows: readonly ImportRow[]): string {
  const total = rows.reduce(
    (sum, [, , usd, kg]) => ({ usd: sum.usd + usd, kg: sum.kg + kg }),
    { usd: 0, kg: 0 }
  )
  const items = [
    item({
      balPayments: -total.usd,
      expDlr: 0,
      expWgt: 0,
      hsCd: "-",
      impDlr: total.usd,
      impWgt: total.kg,
      statCd: "-",
      statCdCntnKor1: "-",
      statKor: "-",
      year: "총계",
    }),
    ...rows.map(([year, country, usd, kg]) =>
      item({
        balPayments: -usd,
        expDlr: 0,
        expWgt: 0,
        hsCd: "8112923000",
        impDlr: usd,
        impWgt: kg,
        statCd: country,
        statCdCntnKor1: country,
        statKor: "갈륨",
        year,
      })
    ),
  ]
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><response><header><resultCode>00</resultCode><resultMsg>정상서비스.</resultMsg></header><body><items>${items.join("")}</items></body></response>`
}

/** 요청이 잘못됐을 때(예: 조회 기간이 1년을 넘음)의 응답. */
export function nitemtradeErrorXml(code: string, message: string): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><response><header><resultCode>${code}</resultCode><resultMsg>${message}</resultMsg></header><body/></response>`
}

/** 서비스 키가 틀렸을 때 게이트웨이가 주는 응답. */
export const UNREGISTERED_KEY_XML = `<?xml version="1.0" encoding="UTF-8"?>
<OpenAPI_ServiceResponse>
<cmmMsgHeader>
  <errMsg>SERVICE_KEY_IS_NOT_REGISTERED_ERROR</errMsg>
  <returnAuthMsg>등록되지 않은 서비스키</returnAuthMsg>
  <returnReasonCode>30</returnReasonCode>
</cmmMsgHeader>
</OpenAPI_ServiceResponse>`
