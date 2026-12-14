import Image from "next/image"
import { cn } from "@/lib/utils"

const SPOKES = Array.from({ length: 12 }, (_, i) => i)

/* classic 12-spoke spinner: each capsule fades in turn around the ring */
export function Spinner({ className, size = 36 }: { className?: string; size?: number }) {
  return (
    <span aria-hidden className={cn("relative inline-block", className)} style={{ width: size, height: size }}>
      {SPOKES.map((i) => (
        <span
          key={i}
          className="bm-spoke absolute top-0 left-1/2 h-[30%] w-[9%] -translate-x-1/2 rounded-full bg-current"
          style={{ transform: `translateX(-50%) rotate(${i * 30}deg)`, transformOrigin: `50% ${size / 2}px`, animationDelay: `${(i - 12) * 0.1}s` }}
        />
      ))}
    </span>
  )
}

export function Loader({ className, label = "Loading" }: { className?: string; label?: string }) {
  return (
    <div role="status" aria-live="polite" className={cn("flex flex-col items-center gap-3", className)}>
      <Spinner />
      <span className="text-xs font-semibold text-muted-foreground">{label}…</span>
    </div>
  )
}

export function SplashLoader({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-brand text-white">
      <Image src="/brand/bimster2.png" alt="Bimster" width={934} height={315} priority className="w-32" />
      <Spinner size={32} />
      <span className="sr-only">{label}</span>
    </div>
  )
}
