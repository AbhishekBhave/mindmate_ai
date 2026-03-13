import { cn } from "@/lib/utils"
import type { HTMLAttributes } from "react"

interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  lines?: number
}

export function Skeleton({ className, lines = 1, ...props }: SkeletonProps) {
  if (lines > 1) {
    return (
      <div className={cn("space-y-2", className)} {...props}>
        {Array.from({ length: lines }).map((_, idx) => (
          <div
            key={idx}
            className="h-4 w-full rounded-md bg-muted animate-pulse"
            style={{ opacity: 1 - idx * 0.08 }}
          />
        ))}
      </div>
    )
  }

  return (
    <div
      className={cn("h-4 w-full rounded-md bg-muted animate-pulse", className)}
      {...props}
    />
  )
}
