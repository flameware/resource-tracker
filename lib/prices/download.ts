/** Pink Sheet·IMF 파일 내려받기. 둘 다 파일을 통째로 받고 Last-Modified로 변경 여부를 판단한다. */

export type DownloadedFile = {
  /** 헤더가 없거나 읽을 수 없으면 null. */
  lastModified: Date | null
  data: Uint8Array
}

type GetOptions = {
  headers?: Record<string, string>
  /** 실패 메시지를 출처의 에러로 감싼다. */
  error: (message: string) => Error
}

export async function get(
  fetchImpl: typeof fetch,
  url: string,
  { headers, error }: GetOptions
): Promise<Response> {
  const response = await fetchImpl(url, { redirect: "follow", headers })
  if (response.status === 304) return response
  if (!response.ok) throw error(`GET ${url} returned ${response.status}`)
  return response
}

/** `since`를 주면 조건부 GET을 보내고, 파일이 그 뒤로 바뀌지 않았으면(304) 내려받지 않고 null이다. */
export async function downloadIfModified(
  fetchImpl: typeof fetch,
  url: string,
  since: Date | null,
  options: GetOptions
): Promise<DownloadedFile | null> {
  const headers = { ...options.headers }
  if (since) headers["if-modified-since"] = since.toUTCString()
  const response = await get(fetchImpl, url, { ...options, headers })
  if (response.status === 304) return null
  const header = response.headers.get("last-modified")
  const parsed = header ? new Date(header) : null
  return {
    lastModified: parsed && !Number.isNaN(parsed.getTime()) ? parsed : null,
    data: new Uint8Array(await response.arrayBuffer()),
  }
}
