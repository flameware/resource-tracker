import { listSearchCatalog } from "@/db/queries/search"

// 빌드 때 만들고, 관리에서 종목을 바꾸면 stockPaths가 다시 만든다.
export const dynamic = "force-static"

export async function GET() {
  return Response.json(await listSearchCatalog())
}
