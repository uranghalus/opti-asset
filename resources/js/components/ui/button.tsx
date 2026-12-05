import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import * as React from "react"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-[color,box-shadow] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90",
        destructive:
          "bg-destructive text-white shadow-xs hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40",
        outline:
          "border border-input bg-background shadow-xs hover:bg-accent hover:text-accent-foreground",
        secondary:
          "bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
        /* Sekunder (outline): 1px border, surface fill — tanpa lift, tanpa
           bayangan dekoratif (DESIGN.md — Buttons, Elevation & Depth). */
        "soft-primary":
          "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 active:bg-primary/95",
        "soft-secondary":
          "border border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground",
        /* CTA sorotan oranye (DESIGN.md v3 — accent-brand #FF7A45 untuk aksi
           utama; teks near-black agar kontras teks ≥ 4.5:1). */
        brand:
          "bg-accent-brand text-accent-brand-ink shadow-xs hover:bg-accent-brand-hover active:bg-accent-brand-hover/90",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3 sm:min-h-[36px] min-h-[44px]",
        sm: "h-8 rounded-md px-3 has-[>svg]:px-2.5 sm:min-h-[32px] min-h-[44px]",
        lg: "h-10 rounded-md px-6 has-[>svg]:px-4 sm:min-h-[40px] min-h-[44px]",
        icon: "size-9 sm:size-9 min-h-[44px] min-w-[44px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
