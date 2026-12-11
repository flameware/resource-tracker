import type { StockSeed } from "./types"

export const kr = (
  ticker: string,
  name: string,
  productType: StockSeed["productType"] = "stock"
) => ({ market: "KR", ticker, name, productType }) as const satisfies StockSeed

export const us = (
  ticker: string,
  name: string,
  productType: StockSeed["productType"] = "stock"
) => ({ market: "US", ticker, name, productType }) as const satisfies StockSeed
