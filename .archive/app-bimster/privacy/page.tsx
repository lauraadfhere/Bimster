import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: "Privacy",
  description: "How Bimster handles your readings in demo mode and with the Parse backend connected.",
}

export default function PrivacyPage() {
  return (
    <main className="bg-white">
      <div className="border-b bg-background">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
          <h1 className="text-3xl font-black tracking-[-0.02em] text-brand-deep md:text-4xl">Privacy</h1>
        </div>
      </div>
      <div className="mx-auto max-w-4xl space-y-10 px-4 py-12 sm:px-6">
        <section>
          <h2 className="text-xl font-black text-brand-deep">Demo mode — nothing is uploaded</h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            Without Parse credentials, the platform runs entirely in your browser. Real readings (from a device or an
            imported file) are kept in this browser’s storage until you press Clear all readings. Anyone using the same
            browser profile can see them, so clear them on a shared computer. Export regularly — clearing browser data
            deletes them. Simulated and example readings are never saved.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-black text-brand-deep">With the backend connected</h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            When Parse credentials are configured, readings belong to your account and are readable by your account and
            the clinician role, per the access rules in{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">backend/schema.json</code>. Test data
            (simulated or example) stays out of the backend.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-black text-brand-deep">What is never collected</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-7 text-muted-foreground">
            <li>No analytics, advertising trackers or third-party pixels.</li>
            <li>No reading is transmitted in demo mode — the network is only touched to load the page itself.</li>
            <li>Invented demonstration data is always marked and is never merged with real measurements.</li>
          </ul>
        </section>
        <p className="text-sm text-muted-foreground">
          Manage data on the <Link href="/dashboard/settings" className="font-semibold text-brand underline">settings page</Link>.
        </p>
      </div>
    </main>
  )
}
