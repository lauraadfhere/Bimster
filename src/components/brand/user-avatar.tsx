/* eslint-disable @next/next/no-img-element -- avatars are small data URLs, not optimisable assets */
import { UserRound } from "lucide-react"
import type { SessionUser } from "@/lib/backend"
import { cn } from "@/lib/utils"

export const initials = (n: string) =>
  n.split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase() || "?"

export function UserAvatar({ user, className }: { user: SessionUser | null; className?: string }) {
  return (
    <span className={cn("relative inline-flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-zinc-900 text-xs font-black text-white", className)}>
      {user?.avatar ? (
        <img src={user.avatar} alt="" className="size-full object-cover" />
      ) : user ? (
        initials(user.name)
      ) : (
        <UserRound className="size-[55%]" />
      )}
    </span>
  )
}

/* square-crops and downsizes a picked image to a small JPEG data URL (~10 KB) */
export function resizeAvatar(file: File, size = 160): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) return reject(new Error("Choose an image file."))
    const img = new Image()
    img.onload = () => {
      const s = Math.min(img.width, img.height)
      const canvas = document.createElement("canvas")
      canvas.width = canvas.height = size
      canvas.getContext("2d")!.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size)
      URL.revokeObjectURL(img.src)
      resolve(canvas.toDataURL("image/jpeg", 0.85))
    }
    img.onerror = () => reject(new Error("That image could not be read."))
    img.src = URL.createObjectURL(file)
  })
}
