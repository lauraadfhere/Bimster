"use client"

import { useEffect, useState } from "react"
import Link from "@/components/locale-link"
import { Camera, Cpu, Plus, Printer, Trash2 } from "lucide-react"
import { UserAvatar, resizeAvatar } from "@/components/brand/user-avatar"
import { toast } from "sonner"
import { useReadings } from "@/components/providers/readings-provider"
import { backend, type DeviceRecord } from "@/lib/backend"
import { Barcode, shortId } from "@/components/brand/barcode"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const MODELS = ["Bluetooth cuff monitor", "USB serial board", "Bimster Hub", "Other"]

function Panel({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-lg bg-white shadow-depth-2">
      <div className="flex items-center justify-between border-b px-5 py-3.5">
        <h2 className="font-bold">{title}</h2>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  )
}

export default function ProfilePage() {
  const { user } = useReadings()
  return <ProfileView key={user?.email ?? "anonymous"} />
}

function ProfileView() {
  const { user, updateProfile, data } = useReadings()
  const [name, setName] = useState(user?.name ?? "")
  const [clinic, setClinic] = useState(user?.clinic ?? "")
  const [saving, setSaving] = useState(false)
  const [devices, setDevices] = useState<DeviceRecord[]>([])
  const [dName, setDName] = useState("")
  const [dModel, setDModel] = useState(MODELS[0])
  const [dSerial, setDSerial] = useState("")

  useEffect(() => {
    backend.devices.list().then(setDevices).catch(() => setDevices([]))
  }, [user])

  const save = async () => {
    setSaving(true)
    try {
      await updateProfile({ name: name.trim(), ...(user?.role === "clinician" ? { clinic: clinic.trim() || undefined } : {}) })
      toast.success("Profile saved")
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const addDevice = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const d = await backend.devices.add({ name: dName.trim(), model: dModel, serial: dSerial.trim() })
      setDevices((l) => [...l, d])
      setDName("")
      setDSerial("")
      toast.success(`${d.name} registered`)
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const pickAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    try {
      await updateProfile({ avatar: await resizeAvatar(file) })
      toast.success("Photo updated")
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const removeDevice = async (d: DeviceRecord) => {
    await backend.devices.remove(d.id)
    setDevices((l) => l.filter((x) => x.id !== d.id))
  }

  const patientId = user ? shortId(user.email, "PT") : null

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-[-0.02em]">Profile</h1>
          <p className="mt-1 text-sm text-muted-foreground">Your details, your patient ID and the devices paired to your account.</p>
        </div>
        <Button variant="outline" onClick={() => window.print()} className="print:hidden">
          <Printer /> Print ID cards
        </Button>
      </div>

      {user ? (
        <div className="grid gap-6 xl:grid-cols-[1fr_1.1fr]">
          <div className="overflow-hidden rounded-lg bg-white shadow-depth-2">
            <div className="flex items-center gap-4 bg-brand px-5 py-5 text-white">
              <div className="relative shrink-0">
                <UserAvatar user={user} className="size-16 bg-white text-lg text-brand ring-4 ring-white/20" />
                <label className="absolute -end-1 -bottom-1 flex size-7 cursor-pointer items-center justify-center rounded-full bg-white text-zinc-900 shadow-depth-2 transition hover:scale-105" title="Change photo">
                  <Camera className="size-3.5" />
                  <input type="file" accept="image/*" className="sr-only" onChange={pickAvatar} aria-label="Change profile photo" />
                </label>
              </div>
              <div className="min-w-0">
                <p className="truncate text-lg font-extrabold">{user.name}</p>
                <p className="truncate text-sm text-white/75">{user.email}</p>
                <p className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="inline-flex bg-white/15 px-2 py-0.5 text-[11px] font-bold uppercase">
                    {user.role}
                    {user.clinic ? ` · ${user.clinic}` : ""}
                  </span>
                  {user.avatar && (
                    <button type="button" onClick={() => updateProfile({ avatar: undefined }).then(() => toast.success("Photo removed"))} className="text-[11px] font-semibold text-white/70 underline hover:text-white">
                      Remove photo
                    </button>
                  )}
                </p>
              </div>
            </div>
            <div className="px-5 py-5">
              <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">Patient ID</p>
              <Barcode value={patientId!} className="mt-2 w-full max-w-sm" />
              <p className="mt-3 text-xs text-muted-foreground">
                Show this code at the clinic so staff can match your readings. {data.length} reading(s) on this account.
              </p>
            </div>
          </div>

          <Panel title="Details">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="name">Full name</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" value={user.email} disabled />
              </div>
              {user.role === "clinician" && (
                <div className="space-y-1.5">
                  <Label htmlFor="clinic">Clinic</Label>
                  <Input id="clinic" value={clinic} onChange={(e) => setClinic(e.target.value)} />
                </div>
              )}
              <p className="text-xs text-muted-foreground">Your role is set by your clinic and cannot be changed here.</p>
              <Button onClick={save} disabled={saving || !name.trim()}>
                {saving ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </Panel>
        </div>
      ) : (
        <div className="rounded-lg bg-white p-6 shadow-depth-2">
          <p className="font-bold">You are in demo mode</p>
          <p className="mt-1 text-sm text-muted-foreground">Sign in to get a patient ID and keep your profile with your account. Devices below are kept in this browser.</p>
          <Button className="mt-4" nativeButton={false} render={<Link href="/login" />}>
            Sign in
          </Button>
        </div>
      )}

      <Panel title={`Devices (${devices.length})`}>
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {devices.map((d) => {
            const code = shortId(d.serial || d.id, "BM")
            return (
              <article key={d.id} className="rounded-lg border bg-white p-4 shadow-depth-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 truncate font-bold">
                      <Cpu className="size-4 shrink-0 text-brand" /> {d.name}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {d.model}
                      {d.serial ? ` · S/N ${d.serial}` : ""}
                    </p>
                  </div>
                  <button type="button" onClick={() => removeDevice(d)} className="rounded p-1 text-muted-foreground hover:bg-red-50 hover:text-red-700 print:hidden" aria-label={`Remove ${d.name}`}>
                    <Trash2 className="size-4" />
                  </button>
                </div>
                <Barcode value={code} className="mt-3 w-full" />
              </article>
            )
          })}

          <form onSubmit={addDevice} className="flex flex-col gap-3 rounded-lg border border-dashed p-4 print:hidden">
            <p className="flex items-center gap-1.5 text-sm font-bold">
              <Plus className="size-4 text-brand" /> Register a device
            </p>
            <Input required placeholder="Name, e.g. Kitchen monitor" value={dName} onChange={(e) => setDName(e.target.value)} />
            <select value={dModel} onChange={(e) => setDModel(e.target.value)} className="h-9 rounded-md border bg-white px-2.5 text-sm">
              {MODELS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <Input placeholder="Serial number (optional)" value={dSerial} onChange={(e) => setDSerial(e.target.value)} />
            <Button type="submit" disabled={!dName.trim()}>
              Add device
            </Button>
          </form>
        </div>
      </Panel>
    </div>
  )
}
