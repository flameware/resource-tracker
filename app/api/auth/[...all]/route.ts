import { getAuth } from "@/lib/auth/server"

// `toNextJsHandler(getAuth())`를 모듈 최상위에서 부르면 빌드 때 인스턴스가 만들어진다.
export function GET(request: Request) {
  return getAuth().handler(request)
}

export function POST(request: Request) {
  return getAuth().handler(request)
}
