import { expect, it } from "vitest"

import { withSubjectParticle } from "./korean"

it("받침이 있으면 '이', 없으면 '가'를 붙인다", () => {
  expect(withSubjectParticle("철")).toBe("철이")
  expect(withSubjectParticle("칼륨")).toBe("칼륨이")
  expect(withSubjectParticle("구리")).toBe("구리가")
  expect(withSubjectParticle("코발트")).toBe("코발트가")
})
