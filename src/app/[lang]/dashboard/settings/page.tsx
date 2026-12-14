import { SettingsPanel } from "@/components/dashboard/settings-panel"

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-[-0.02em]">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Backend, account and data.</p>
      </div>
      <SettingsPanel />
    </div>
  )
}
