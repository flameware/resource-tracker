import { getResourceAdminState } from "@/db/admin/resource-state"
import { getAdminSession } from "@/lib/auth/guard"

// 자원 상세는 정적 페이지라 관리자 전용 항목을 싣지 않는다. 화면이 열린 뒤 브라우저가 여기서
// 따로 받아 온다(`useResourceAdminState`).
const PRIVATE = { "cache-control": "private, no-store" }

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
): Promise<Response> {
  const session = await getAdminSession(request.headers)
  if (!session) return new Response(null, { status: 401, headers: PRIVATE })

  const { slug } = await params
  const state = await getResourceAdminState(slug)
  if (!state) return new Response(null, { status: 404, headers: PRIVATE })
  return Response.json(state, { headers: PRIVATE })
}
