import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-16 w-full rounded-lg border border-fc-border bg-fc-canvas px-3 py-2 text-base text-fc-ink shadow-xs transition-[color,box-shadow] outline-none placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-[3px] focus-visible:ring-fc-primary/30 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
