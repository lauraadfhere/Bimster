"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "@/components/locale-link"
import { useRouter } from "next/navigation"
import { ArrowLeft, LogOut, Stethoscope, UserRound } from "lucide-react"
import { toast } from "sonner"
import { useReadings } from "@/components/providers/readings-provider"
import { useI18n } from "@/lib/i18n"
import { UserAvatar } from "@/components/brand/user-avatar"
import { Spinner } from "@/components/brand/loader"
import { cn } from "@/lib/utils"
import type { SessionUser } from "@/lib/backend"

const DEMO_ACCOUNTS = [
  { label: "Patient", icon: UserRound, email: "patient@bimster.demo", password: "BimsterDemo2026" },
  { label: "Clinician", icon: Stethoscope, email: "clinician@bimster.demo", password: "BimsterDemo2026" },
]

const field = "block h-11 w-full rounded-none border border-zinc-300 bg-white px-3 text-[15px] text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-zinc-900"
const primary = "inline-flex h-11 w-full items-center justify-center gap-2 rounded-none bg-zinc-900 px-5 text-sm font-bold text-white transition hover:bg-black disabled:opacity-40"
const secondary = "inline-flex h-11 w-full items-center justify-center gap-2 rounded-none border border-zinc-300 bg-white px-5 text-sm font-bold text-zinc-900 transition hover:border-zinc-900"

function Label({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-bold tracking-wide text-zinc-600 uppercase">
      {children}
    </label>
  )
}

export default function LoginPage() {
  const router = useRouter()
  const { href } = useI18n()
  const { user, login, signup, logout, backendInfo, hydrated } = useReadings()
  const [mode, setMode] = useState<"login" | "register">("login")
  const [step, setStep] = useState<"email" | "auth">("email")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [name, setName] = useState("")
  const [role, setRole] = useState<SessionUser["role"]>("patient")
  const [clinic, setClinic] = useState("")
  const [pending, setPending] = useState(false)

  const run = async (fn: () => Promise<SessionUser>) => {
    setPending(true)
    try {
      await fn()
      toast.success("Signed in — opening your dashboard")
      router.push(href("/dashboard/start"))
    } catch (e) {
      toast.error((e as Error).message || "Could not sign in")
    } finally {
      setPending(false)
    }
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (step === "email") {
      if (email.includes("@")) setStep("auth")
      return
    }
    run(() => (mode === "login" ? login(email, password) : signup({ name: name.trim(), email, role, clinic: clinic.trim() || undefined }, password)))
  }

  const switchMode = (m: "login" | "register") => {
    setMode(m)
    setStep(email.includes("@") ? "auth" : "email")
  }

  return (
    <main className="relative grid min-h-dvh lg:grid-cols-[1fr_minmax(440px,36%)]">
      {/* Photo */}
      <div className="absolute inset-0 lg:relative">
        <Image src="/images/login-bg.jpg" alt="" fill priority sizes="(min-width: 1024px) 64vw, 100vw" className="object-cover object-[30%_50%]" />
        <div className="absolute inset-0 bg-black/45 lg:bg-black/25" />
        <div className="absolute inset-x-0 bottom-0 hidden p-10 text-white lg:block">
          <p className="max-w-md text-3xl leading-tight font-extrabold">Measure at home. Share with your clinic.</p>
          <p className="mt-3 max-w-md text-sm text-white/80">Readings from your cuff, analysed against the AHA/ACC categories and ready as an Excel workbook.</p>
        </div>
      </div>

      {/* Panel */}
      <section className="relative z-10 m-4 flex flex-col bg-white px-8 py-8 shadow-depth-3 sm:mx-auto sm:my-10 sm:w-[440px] lg:m-0 lg:w-auto lg:px-12 lg:shadow-none">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="Bimster home" className="inline-flex bg-brand px-3 py-2">
            <Image src="/brand/bimster2.png" alt="Bimster" width={934} height={315} className="h-6 w-auto" />
          </Link>
          <Link href="/" className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-500 hover:text-zinc-900">
            <ArrowLeft className="size-3.5 rtl:rotate-180" /> Home
          </Link>
        </div>

        <div className="my-auto py-10">
          {!hydrated ? (
            <div className="flex justify-center py-20 text-zinc-700">
              <Spinner />
            </div>
          ) : user ? (
            <div>
              <UserAvatar user={user} className="size-16 text-lg" />
              <h1 className="mt-5 text-2xl font-extrabold text-zinc-900">Welcome back, {user.name.split(" ")[0]}</h1>
              <p className="mt-1 text-sm text-zinc-500">
                {user.email} · {user.role}
                {user.clinic ? ` · ${user.clinic}` : ""}
              </p>
              <div className="mt-8 space-y-2.5">
                <Link href="/dashboard/start" className={primary}>
                  Open the dashboard
                </Link>
                <button type="button" className={secondary} onClick={() => logout().then(() => toast.success("Signed out"))}>
                  <LogOut className="size-4" /> Log out
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 border-b">
                {(["login", "register"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => switchMode(m)}
                    className={cn("-mb-px border-b-2 pb-3 text-sm font-bold transition", mode === m ? "border-zinc-900 text-zinc-900" : "border-transparent text-zinc-400 hover:text-zinc-700")}
                  >
                    {m === "login" ? "Log in" : "Sign up"}
                  </button>
                ))}
              </div>

              <h1 className="mt-8 text-2xl font-extrabold text-zinc-900">{mode === "login" ? "Log in to Bimster" : "Create your account"}</h1>
              <p className="mt-1 text-sm text-zinc-500">
                {step === "email" ? "Enter your email to get started." : mode === "login" ? "Enter your password." : "A few details and you're ready."}
              </p>

              <form onSubmit={submit} className="mt-6 space-y-4">
                {step === "email" ? (
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <input id="email" type="email" required autoFocus autoComplete="email" className={field} value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                ) : (
                  <>
                    <button type="button" onClick={() => setStep("email")} className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-900">
                      <ArrowLeft className="size-3.5 rtl:rotate-180" /> {email}
                    </button>
                    {mode === "register" && (
                      <div>
                        <Label htmlFor="name">Full name</Label>
                        <input id="name" required className={field} value={name} onChange={(e) => setName(e.target.value)} />
                      </div>
                    )}
                    <div>
                      <Label htmlFor="pass">Password</Label>
                      <input
                        id="pass"
                        type="password"
                        required
                        autoFocus
                        minLength={mode === "register" ? 8 : undefined}
                        autoComplete={mode === "login" ? "current-password" : "new-password"}
                        className={field}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                    </div>
                    {mode === "register" && (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label htmlFor="role">I am a</Label>
                          <select id="role" className={field} value={role} onChange={(e) => setRole(e.target.value as SessionUser["role"])}>
                            <option value="patient">Patient</option>
                            <option value="clinician">Clinician</option>
                          </select>
                        </div>
                        {role === "clinician" && (
                          <div>
                            <Label htmlFor="clinic">Clinic</Label>
                            <input id="clinic" className={field} value={clinic} onChange={(e) => setClinic(e.target.value)} />
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
                <button type="submit" className={primary} disabled={pending || (step === "email" ? !email.includes("@") : !password || (mode === "register" && !name.trim()))}>
                  {pending ? <Spinner size={18} /> : step === "email" ? "Continue" : mode === "login" ? "Log in" : "Create account"}
                </button>
              </form>

              <div className="mt-8 border-t pt-6">
                <p className="text-xs font-bold tracking-wide text-zinc-500 uppercase">Try a demo account</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {DEMO_ACCOUNTS.map((d) => (
                    <button
                      key={d.email}
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        setMode("login")
                        setEmail(d.email)
                        setPassword(d.password)
                        setStep("auth")
                      }}
                      onDoubleClick={() => run(() => login(d.email, d.password))}
                      className="flex items-center gap-2.5 rounded-none border border-zinc-200 p-3 text-start transition hover:border-zinc-900"
                    >
                      <d.icon className="size-5 shrink-0 text-zinc-900" />
                      <span className="min-w-0">
                        <span className="block text-sm font-bold text-zinc-900">{d.label}</span>
                        <span className="block truncate font-mono text-[10px] text-zinc-500">{d.email}</span>
                      </span>
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-zinc-500">
                  Click to fill in, double-click to log in straight away. Password: <span className="font-mono">BimsterDemo2026</span>
                </p>
              </div>
            </>
          )}
        </div>

        <p className="text-[11px] text-zinc-400">
          © 2026 Bimster · <Link href="/privacy" className="hover:text-zinc-700">Privacy</Link> · {backendInfo.live ? "Secured by Parse" : "Demo mode"}
        </p>
      </section>
    </main>
  )
}
