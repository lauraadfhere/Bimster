"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Globe, KeyRound, MoveLeft } from "lucide-react"
import { toast } from "sonner"
import { useReadings } from "@/components/providers/readings-provider"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { SessionUser } from "@/lib/backend"

function LogoBlock() {
  return (
    <span className="inline-flex bg-brand px-3 py-2">
      <Image src="/brand/bimster.png" alt="bimster" width={899} height={197} priority className="h-5 w-auto" />
    </span>
  )
}

export default function AccountPage() {
  const router = useRouter()
  const { user, login, signup, logout, backendInfo, hydrated } = useReadings()
  const [step, setStep] = useState<"email" | "auth">("email")
  const [mode, setMode] = useState<"login" | "register">("login")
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
      router.push("/dashboard")
    } catch (e) {
      toast.error((e as Error).message || "Could not sign in")
    } finally {
      setPending(false)
    }
  }

  if (hydrated && user) {
    return (
      <main className="mx-auto flex max-w-md flex-col gap-3 px-4 py-16">
        <div className="rounded-md border bg-white p-8 shadow-sm">
          <div className="flex items-start justify-between">
            <LogoBlock />
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Globe className="size-3.5" /> English
            </span>
          </div>
          <h1 className="mt-8 text-xl font-semibold">Signed in</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {user.name} · {user.email} · {user.role}
            {user.clinic ? ` · ${user.clinic}` : ""}
          </p>
          <Button className="mt-6 w-full" render={<Link href="/dashboard" />}>
            Open the dashboard
          </Button>
          <Button variant="outline" className="mt-2 w-full" onClick={() => logout()}>
            Sign out
          </Button>
          <p className="mt-4 text-center text-xs text-muted-foreground">Backend: {backendInfo.label}</p>
        </div>
      </main>
    )
  }

  return (
    <main className="mx-auto flex max-w-md flex-col gap-3 px-4 py-16">
      {/* Card */}
      <div className="rounded-md border bg-white p-8 shadow-sm">
        <div className="flex items-start justify-between">
          <LogoBlock />
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Globe className="size-3.5" /> English
          </span>
        </div>

        {step === "email" ? (
          <>
            <h1 className="mt-8 text-xl font-semibold">Login or register</h1>
            <p className="mt-1 text-sm text-muted-foreground">Enter your email to get started</p>
            <form
              className="mt-6"
              onSubmit={(e) => {
                e.preventDefault()
                if (email.includes("@")) setStep("auth")
              }}
            >
              <Input
                type="email"
                required
                autoFocus
                autoComplete="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button type="submit" className="mt-4" disabled={!email.includes("@")}>
                Continue
              </Button>
            </form>
          </>
        ) : (
          <>
            <button
              type="button"
              className="mt-8 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-brand"
              onClick={() => setStep("email")}
            >
              <MoveLeft className="size-3.5" /> {email}
            </button>
            <h1 className="mt-3 text-xl font-semibold">
              {mode === "login" ? "Enter your password" : "Create your account"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {mode === "login"
                ? "Welcome back — sign in to open your readings."
                : "A few details and your account is ready."}
            </p>
            <form
              className="mt-6 space-y-4"
              onSubmit={(e) => {
                e.preventDefault()
                run(() =>
                  mode === "login"
                    ? login(email, password)
                    : signup({ name, email, role, clinic: clinic || undefined }, password),
                )
              }}
            >
              {mode === "register" && (
                <div className="space-y-2">
                  <Label htmlFor="name">Full name</Label>
                  <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="pass">Password</Label>
                <Input
                  id="pass"
                  type="password"
                  required
                  autoFocus
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              {mode === "register" && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>I am a</Label>
                    <Select value={role} onValueChange={(v) => setRole(v as SessionUser["role"])}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="patient">Patient</SelectItem>
                        <SelectItem value="clinician">Clinician</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {role === "clinician" && (
                    <div className="space-y-2">
                      <Label htmlFor="clinic">Clinic</Label>
                      <Input id="clinic" value={clinic} onChange={(e) => setClinic(e.target.value)} placeholder="Practice name" />
                    </div>
                  )}
                </div>
              )}
              <Button type="submit" disabled={pending || !password || (mode === "register" && !name)}>
                {pending ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
              </Button>
            </form>
            <p className="mt-4 text-xs text-muted-foreground">
              {mode === "login" ? (
                <>
                  First time here?{" "}
                  <button type="button" className="font-semibold text-brand" onClick={() => setMode("register")}>
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already registered?{" "}
                  <button type="button" className="font-semibold text-brand" onClick={() => setMode("login")}>
                    Sign in
                  </button>
                </>
              )}
            </p>
          </>
        )}
      </div>

      {/* Passkey */}
      <button
        type="button"
        className="flex w-full items-center justify-center gap-2 rounded-md border bg-white px-4 py-3 text-sm font-medium shadow-sm transition-colors hover:bg-accent"
        onClick={() => toast.info("Passkeys aren't enabled in the demo — use email and password.")}
      >
        <KeyRound className="size-4" /> Login with a passkey
      </button>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        <Link href="/privacy" className="underline underline-offset-2 hover:text-brand">
          Privacy policy
        </Link>
        {" | "}
        <Link href="/support" className="underline underline-offset-2 hover:text-brand">
          Cookie policy
        </Link>
        {" · © "}
        {new Date().getFullYear()}, Bimster. All rights reserved.
      </p>
      <p className="text-center text-xs text-muted-foreground">
        Or skip the account —{" "}
        <Link href="/dashboard" className="font-semibold text-brand underline underline-offset-2">
          the demo dashboard
        </Link>{" "}
        works without one.
      </p>
    </main>
  )
}
