import Image from "next/image"
import Link from "@/components/locale-link"
import { cn } from "@/lib/utils"

export function BimsterMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
      <path
        d="M3 16c3.5 0 4.5-6.5 6.2-6.5 1.8 0 2.4 9 4.1 9s2.4-11.5 4.3-11.5c1.7 0 2 6.5 3.7 6.5H25"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="25" cy="16" r="2.4" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function BimsterLogo({
  href = "/",
  dark = false,
  tagline = true,
  className,
}: {
  href?: string | null
  dark?: boolean
  tagline?: boolean
  className?: string
}) {
  const inner = (
    <span className={cn("inline-flex flex-col", className)}>
      <Image
        src={dark ? "/brand/bimster2-navy.png" : "/brand/bimster2.png"}
        alt="bimster"
        width={934}
        height={315}
        priority
        className="h-8 w-auto"
      />
      {tagline && (
        <span className={cn("mt-1 text-[0.62rem] font-semibold tracking-[0.06em]", dark ? "text-muted-foreground" : "text-white/80")}>
          Better Path
        </span>
      )}
    </span>
  )
  if (!href) return inner
  return (
    <Link href={href} aria-label="Bimster home" className="inline-flex">
      {inner}
    </Link>
  )
}
