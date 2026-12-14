"use client"

import { useState } from "react"
import Link from "next/link"
import { X } from "lucide-react"

/* Fixed help widget + feedback tab, mirroring the reference site's edge chrome. */
export function ChatWidget() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <a
        href="mailto:hello@bimster.example"
        className="fixed top-1/2 right-0 z-40 hidden -translate-y-1/2 rotate-180 rounded-l-sm bg-yellow-300 px-1.5 py-3 text-[11px] font-bold tracking-wide text-yellow-950 shadow-md [writing-mode:vertical-rl] md:block"
      >
        Your feedback ?
      </a>
      <div className="fixed right-4 bottom-4 z-40 flex items-end gap-2">
        {open && (
          <div className="w-72 rounded-2xl border bg-white p-4 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-bold">Chat with us</p>
              <button onClick={() => setOpen(false)} aria-label="Close chat" className="rounded p-0.5 hover:bg-muted">
                <X className="size-4" />
              </button>
            </div>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              This demo has no live agent, but the support guide answers most questions about connecting a monitor,
              importing files and reading the categories.
            </p>
            <Link
              href="/support"
              className="mt-3 inline-flex h-9 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand/90"
            >
              Open the support guide
            </Link>
          </div>
        )}
        <button
          onClick={() => setOpen((o) => !o)}
          aria-label="Chat with us"
          className="grid size-14 place-items-center rounded-full border-4 border-white bg-brand text-white shadow-lg transition-transform hover:scale-105"
        >
          <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="12" cy="12" r="9" />
            <circle cx="9" cy="10.5" r="0.6" fill="currentColor" />
            <circle cx="15" cy="10.5" r="0.6" fill="currentColor" />
            <path d="M8.5 14c1 1.2 2.2 1.8 3.5 1.8s2.5-.6 3.5-1.8" />
          </svg>
        </button>
      </div>
    </>
  )
}
