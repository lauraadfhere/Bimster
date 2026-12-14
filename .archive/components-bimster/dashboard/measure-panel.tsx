"use client"

import { Bluetooth, Play, Square, Usb } from "lucide-react"
import { useReadings } from "@/components/providers/readings-provider"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export function MeasurePanel() {
  const { supported, busy, link, packet, who, setWho, every, setEvery, connectBLE, connectUSB, startSimulation, stopDevice } =
    useReadings()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Measure with a device</CardTitle>
        <CardDescription>
          One path for every source — real readings replace test data, test data never joins real data.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex flex-wrap gap-2.5">
          <Button onClick={connectBLE} disabled={busy || !supported.ble}>
            <Bluetooth data-icon="inline-start" /> Connect Bluetooth monitor
          </Button>
          <Button variant="outline" onClick={connectUSB} disabled={busy || !supported.usb}>
            <Usb data-icon="inline-start" /> Connect USB device
          </Button>
          <Button variant="secondary" onClick={startSimulation} disabled={busy}>
            <Play data-icon="inline-start" /> Start simulation
          </Button>
          <Button variant="destructive" onClick={() => stopDevice()} disabled={!busy}>
            <Square data-icon="inline-start" /> Stop
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="who">Person</Label>
            <Input id="who" maxLength={40} placeholder="name or ID" value={who} onChange={(e) => setWho(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Ask USB device every</Label>
            <Select value={String(every)} onValueChange={(v) => setEvery(Number(v))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">never (device decides)</SelectItem>
                <SelectItem value="1">1 minute</SelectItem>
                <SelectItem value="5">5 minutes</SelectItem>
                <SelectItem value="30">30 minutes</SelectItem>
                <SelectItem value="720">12 hours</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-sm font-medium" role="status">
            {link}
          </p>
          {packet && (
            <p className="font-mono text-xs break-all text-muted-foreground" aria-label="Last packet">
              {packet}
            </p>
          )}
          {!supported.ble && !supported.usb ? (
            <p className="text-sm text-muted-foreground">
              This browser cannot connect to devices. Use Chrome or Edge on a computer or Android — the simulation works
              everywhere.
            </p>
          ) : !supported.ble ? (
            <p className="text-sm text-muted-foreground">Bluetooth is not available in this browser. Use Chrome or Edge.</p>
          ) : !supported.usb ? (
            <p className="text-sm text-muted-foreground">USB connection is not available in this browser.</p>
          ) : null}
        </div>

        <p className="rounded-lg bg-muted/60 px-4 py-3 text-sm leading-6 text-muted-foreground">
          Home readings: rest 5 minutes, sit with your arm supported at heart level, take two readings one minute apart,
          at the same times each day.
        </p>
      </CardContent>
    </Card>
  )
}
