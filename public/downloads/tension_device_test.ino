// Tension simulation: USB link test for Arduino or ESP32.
// Sends INVENTED values. It does not measure blood pressure.
// Protocol, 115200 baud: "BP,systolic,diastolic,pulse". Send "M" to request one.

void sendReading() {
  int sys = random(115, 141);
  int dia = random(72, 91);
  int pulse = random(62, 89);
  Serial.print("BP,");
  Serial.print(sys);
  Serial.print(',');
  Serial.print(dia);
  Serial.print(',');
  Serial.println(pulse);
}

void setup() {
  Serial.begin(115200);
}

void loop() {
  if (Serial.available() && Serial.read() == 'M') {
    sendReading();
  }
}
