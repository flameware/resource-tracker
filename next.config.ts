import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  experimental: {
    // 정적 생성 때 페이지마다 DB를 읽는다. 공용 VM의 연결 한도(전 앱 합계 50)를 넘지 않게
    // 빌드 작업자를 2개로 묶고, 작업자마다 연결 1개만 쓴다(db/index.ts).
    cpus: 2,
  },
}

export default nextConfig
