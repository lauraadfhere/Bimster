import { notFound } from "next/navigation"

/* any unknown path under a language renders the localized 404 inside the app layout */
export default function CatchAll() {
  notFound()
}
