/* Minimal Web Bluetooth / Web Serial types for the device layer. */
interface BluetoothRemoteGATTCharacteristic extends EventTarget {
  value: DataView
  startNotifications(): Promise<BluetoothRemoteGATTCharacteristic>
}
interface BluetoothRemoteGATTService {
  getCharacteristic(id: string): Promise<BluetoothRemoteGATTCharacteristic>
}
interface BluetoothRemoteGATTServer {
  connect(): Promise<BluetoothRemoteGATTServer>
  disconnect(): void
  getPrimaryService(id: string): Promise<BluetoothRemoteGATTService>
}
interface BluetoothDevice extends EventTarget {
  name?: string
  gatt?: BluetoothRemoteGATTServer
}
interface Navigator {
  bluetooth?: {
    requestDevice(options: { filters: { services: string[] }[] }): Promise<BluetoothDevice>
  }
  serial?: {
    requestPort(): Promise<SerialPort>
  }
}
interface SerialPort {
  readable: ReadableStream<Uint8Array>
  writable: WritableStream<Uint8Array>
  open(options: { baudRate: number }): Promise<void>
  close(): Promise<void>
}
