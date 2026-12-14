"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { Spinner } from "@/components/brand/loader"

/* App-wide loader: starts on any internal link click, ends when the new route has rendered. */
export function NavigationLoader() {
  const pathname = usePathname()
  const [loading, setLoading] = useState(false)
  const [shown, setShown] = useState(pathname)

  if (shown !== pathname) {
    setShown(pathname)
    setLoading(false)
  }

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element).closest("a")
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return
      const url = new URL(a.href, location.href)
      if (url.origin !== location.origin || url.pathname === location.pathname) return
      setLoading(true)
    }
    document.addEventListener("click", onClick)
    return () => document.removeEventListener("click", onClick)
  }, [])

  useEffect(() => {
    if (!loading) return
    const t = setTimeout(() => setLoading(false), 10000)
    return () => clearTimeout(t)
  }, [loading])

  if (!loading) return null
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-0 z-[100]">
      <div className="bm-progress h-[3px] bg-white mix-blend-difference" />
      <div className="absolute end-4 top-20 flex items-center gap-2 bg-zinc-900 px-3 py-2 text-xs font-semibold text-white shadow-depth-3">
        <Spinner size={16} /> Loading
      </div>
    </div>
  )
}
