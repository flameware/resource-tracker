"use client"

import * as React from "react"
import * as SegmentedControlPrimitive from "@ui-sdk/react/segmented-control"
import { cn } from "cn"

function SegmentedControl({
  className,
  children,
  ...props
}: Omit<
  React.ComponentProps<typeof SegmentedControlPrimitive.SegmentedControl>,
  "children"
> & { children?: React.ReactNode }) {
  return (
    <SegmentedControlPrimitive.SegmentedControl
      className={cn(
        "relative isolate inline-flex rounded-2xl bg-muted p-[3px] text-sm",
        className
      )}
      {...props}
    >
      <SegmentedControlPrimitive.SegmentedControlIndicator className="absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) -z-10 h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) rounded-2xl bg-background shadow-sm transition-all duration-200 not-data-visible:hidden data-[activation-direction=none]:transition-none dark:bg-input/30" />
      {children}
    </SegmentedControlPrimitive.SegmentedControl>
  )
}

function SegmentedControlItem({
  className,
  ...props
}: React.ComponentProps<
  typeof SegmentedControlPrimitive.SegmentedControlItem
>) {
  return (
    <SegmentedControlPrimitive.SegmentedControlItem
      className={cn(
        "rounded-2xl px-3 py-1 font-medium text-foreground/60 outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:text-muted-foreground data-checked:text-foreground dark:data-checked:text-foreground",
        className
      )}
      {...props}
    />
  )
}

export { SegmentedControl, SegmentedControlItem }
