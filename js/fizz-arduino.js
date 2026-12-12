/*!
 * Fizz Studio — control an Arduino Uno or an ESP32 from your game.
 *  - USB cable: the desktop app, or Chrome / Edge on the website (Web Serial)
 *  - Wi-Fi (ESP32): the desktop app talks to the board over your network
 * The board runs a small sketch (Tools › Arduino / ESP32 has it, ready to copy). It speaks simple lines:
 *   to the board:  W 13 1 (pin on/off) · P 9 128 (PWM) · S 9 90 (servo) · T 8 440 200 (tone) · N 8 (no tone) · M 2 U (pin mode I/O/U) · R A0 (report an analog pin) · ?
 *   from the board: D2 0 (a watched pin changed) · A0 512 (analog value) · HELLO uno · anything else you print
 * In scripts: arduinoConnect, pinWrite 13, on, servo 9, 90, analogRead("A0"), when message "pin 2 on"…
 */
(function (root) {
'use strict';
function FizzArduinoModule(Fizz) {
  'use strict';
  const K = Fizz.Kit, L = Fizz.Lang;
  const N = () => window.fizzNative;
  const A = Fizz.Arduino = Fizz.Arduino || { conn: null, values: new Map(), log: [], rts: new Set(), board: '', listeners: new Set() };
  const status = () => A.conn ? (A.conn.kind === 'usb' ? 'USB' : 'Wi-Fi ' + A.conn.host) + (A.board ? ' · ' + A.board : '') : 'not connected';
  const emit = () => { for (const f of A.listeners) try { f(); } catch (e) { /* */ } };
  function addLog(dir, text) { A.log.push((dir === 'in' ? '⬅ ' : '➡ ') + text); if (A.log.length > 200) A.log.shift(); emit(); }
  function onLine(line) {
    line = String(line || '').trim(); if (!line) return; addLog('in', line);
    let m;
    if ((m = /^HELLO\s+(.*)$/i.exec(line))) { A.board = m[1]; emit(); }
    for (const rt of A.rts) { try { rt.vm.broadcast('arduino', line); } catch (e) { /* */ } }
    if ((m = /^D(\d+)\s+(-?\d+)$/.exec(line))) { A.values.set('D' + m[1], +m[2]); for (const rt of A.rts) try { rt.vm.broadcast('pin ' + m[1] + (+m[2] ? ' on' : ' off'), +m[2]); } catch (e) { /* */ } return; }
    if ((m = /^A(\d+)\s+(-?\d+)$/.exec(line))) { A.values.set('A' + m[1], +m[2]); return; }
    if (!/^HELLO/i.test(line)) for (const rt of A.rts) try { rt.vm.broadcast(line); } catch (e) { /* */ }
  }
  A.send = function (line) {
    const c = A.conn; if (!c) return false; line = String(line).replace(/[\r\n]+/g, ' ').slice(0, 120); addLog('out', line);
    if (c.kind === 'usb' && c.writer) c.writer.write(line + '\n').catch(() => {});
    else if (c.kind === 'wifi' && N() && N().espSend) N().espSend(line);
    return true;
  };
  A.connectUSB = async function () {
    if (!navigator.serial) throw new Error('USB needs the Fizz Studio desktop app, or Chrome / Edge on a computer.');
    await A.disconnect();
    const port = await navigator.serial.requestPort();
    await port.open({ baudRate: 115200 });
    const enc = new TextEncoderStream(); enc.readable.pipeTo(port.writable).catch(() => {});
    const writer = enc.writable.getWriter();
    const dec = new TextDecoderStream(); port.readable.pipeTo(dec.writable).catch(() => {});
    const reader = dec.readable.getReader();
    A.conn = { kind: 'usb', port, writer, reader }; A.board = ''; emit();
    (async () => { let buf = ''; try { for (;;) { const { value, done } = await reader.read(); if (done) break; buf += value; let i; while ((i = buf.indexOf('\n')) >= 0) { onLine(buf.slice(0, i)); buf = buf.slice(i + 1); } } } catch (e) { /* unplugged */ } if (A.conn && A.conn.port === port) { A.conn = null; emit(); } })();
    setTimeout(() => A.send('?'), 1800); // the Uno restarts when the port opens
    return true;
  };
  A.connectWifi = async function (host, port) {
    host = String(host || '').trim(); if (!host) throw new Error('Type the ESP32\'s address (it prints it in the Serial Monitor).');
    if (!(N() && N().espConnect)) throw new Error('Wi-Fi needs the newest Fizz Studio desktop app. On the website, use a USB cable.');
    await A.disconnect();
    const r = await N().espConnect(host, +port || 5555); if (!r || !r.ok) throw new Error((r && r.error) || 'Could not reach the ESP32. Is it on the same Wi-Fi?');
    A.conn = { kind: 'wifi', host }; A.board = ''; emit(); setTimeout(() => A.send('?'), 300); return true;
  };
  A.disconnect = async function () {
    const c = A.conn; A.conn = null; if (!c) return;
    try { if (c.kind === 'usb') { try { await c.reader.cancel(); } catch (e) { /* */ } try { await c.writer.close(); } catch (e) { /* */ } await c.port.close(); } else if (N() && N().espClose) N().espClose(); } catch (e) { /* */ }
    emit();
  };
  if (N() && N().onEspLine && !A.netHooked) { A.netHooked = true; N().onEspLine(d => { if (d && d.closed) { if (A.conn && A.conn.kind === 'wifi') { A.conn = null; emit(); } return; } onLine(d && d.line !== undefined ? d.line : d); }); }

  /* ---------------- the sketches to upload ---------------- */
  A.SKETCH_UNO = `// Fizz Studio <-> Arduino Uno (USB cable)
// 1. Upload this with the Arduino IDE.  2. In Fizz: Tools > Arduino / ESP32 > Connect USB.
#include <Servo.h>
Servo servos[14]; bool servoOn[14];
int watchD[20], lastD[20]; bool watchA[6]; unsigned long lastA = 0; String line;

void setup() {
  Serial.begin(115200);
  for (int i = 0; i < 20; i++) { watchD[i] = 0; lastD[i] = -1; }
  Serial.println("HELLO uno");
}

int pinOf(String a) { return a.startsWith("A") ? A0 + a.substring(1).toInt() : a.toInt(); }

void handle(String s) {
  s.trim(); if (s.length() == 0) return;
  char c = s.charAt(0);
  int s1 = s.indexOf(' '), s2 = s.indexOf(' ', s1 + 1), s3 = s.indexOf(' ', s2 + 1);
  String a = s1 > 0 ? s.substring(s1 + 1, s2 > 0 ? s2 : s.length()) : "";
  String b = s2 > 0 ? s.substring(s2 + 1, s3 > 0 ? s3 : s.length()) : "";
  String d = s3 > 0 ? s.substring(s3 + 1) : "";
  int pin = pinOf(a);
  switch (c) {
    case 'W': pinMode(pin, OUTPUT); digitalWrite(pin, b.toInt() ? HIGH : LOW); break;
    case 'P': pinMode(pin, OUTPUT); analogWrite(pin, constrain(b.toInt(), 0, 255)); break;
    case 'S': if (pin < 14) { if (!servoOn[pin]) { servos[pin].attach(pin); servoOn[pin] = true; } servos[pin].write(constrain(b.toInt(), 0, 180)); } break;
    case 'T': if (d.length()) tone(pin, b.toInt(), d.toInt()); else tone(pin, b.toInt()); break;
    case 'N': noTone(pin); break;
    case 'M': pinMode(pin, b == "I" ? INPUT : b == "U" ? INPUT_PULLUP : OUTPUT); if (b != "O" && pin < 20) watchD[pin] = 1; break;
    case 'R': if (a.startsWith("A")) watchA[a.substring(1).toInt() % 6] = true; break;
    case '?': Serial.println("HELLO uno"); break;
  }
}

void loop() {
  while (Serial.available()) { char ch = Serial.read(); if (ch == '\\n') { handle(line); line = ""; } else if (line.length() < 60) line += ch; }
  for (int p = 2; p < 20; p++) if (watchD[p]) { int v = digitalRead(p); if (v != lastD[p]) { lastD[p] = v; Serial.print("D"); Serial.print(p); Serial.print(" "); Serial.println(v); } }
  if (millis() - lastA > 50) { lastA = millis(); for (int i = 0; i < 6; i++) if (watchA[i]) { Serial.print("A"); Serial.print(i); Serial.print(" "); Serial.println(analogRead(A0 + i)); } }
}
`;
  A.SKETCH_ESP32 = `// Fizz Studio <-> ESP32 (USB cable or Wi-Fi). Needs the "esp32" boards package 3.0 or newer.
// 1. Type your Wi-Fi name and password below.  2. Upload.  3. Open the Serial Monitor (115200) to see the ESP32's address.
// 4. In Fizz: Tools > Arduino / ESP32 > type that address > Connect Wi-Fi   (or plug in the cable and Connect USB).
#include <WiFi.h>
const char* WIFI_NAME = "your-wifi-name";
const char* WIFI_PASSWORD = "your-wifi-password";

WiFiServer server(5555); WiFiClient client;
String usbLine, netLine; int watchD[40], lastD[40]; bool watchA[40], servoOn[40]; unsigned long lastA = 0;

void out(String s) { Serial.println(s); if (client && client.connected()) client.println(s); }

void setup() {
  Serial.begin(115200);
  for (int i = 0; i < 40; i++) { watchD[i] = 0; lastD[i] = -1; watchA[i] = false; servoOn[i] = false; }
  WiFi.mode(WIFI_STA); WiFi.begin(WIFI_NAME, WIFI_PASSWORD);
  unsigned long t0 = millis(); while (WiFi.status() != WL_CONNECTED && millis() - t0 < 15000) delay(250);
  if (WiFi.status() == WL_CONNECTED) { server.begin(); out("HELLO esp32 " + WiFi.localIP().toString()); }
  else out("HELLO esp32 (no wifi: check the name and password)");
}

void handle(String s) {
  s.trim(); if (s.length() == 0) return;
  char c = s.charAt(0);
  int s1 = s.indexOf(' '), s2 = s.indexOf(' ', s1 + 1), s3 = s.indexOf(' ', s2 + 1);
  String a = s1 > 0 ? s.substring(s1 + 1, s2 > 0 ? s2 : s.length()) : "";
  String b = s2 > 0 ? s.substring(s2 + 1, s3 > 0 ? s3 : s.length()) : "";
  String d = s3 > 0 ? s.substring(s3 + 1) : "";
  if (a.startsWith("A")) a = a.substring(1);
  int pin = a.toInt(); if (pin < 0 || pin > 39) return;
  switch (c) {
    case 'W': pinMode(pin, OUTPUT); digitalWrite(pin, b.toInt() ? HIGH : LOW); break;
    case 'P': analogWrite(pin, constrain(b.toInt(), 0, 255)); break;
    case 'S': if (!servoOn[pin]) { ledcAttach(pin, 50, 16); servoOn[pin] = true; }
              ledcWrite(pin, (uint32_t)((500 + constrain(b.toInt(), 0, 180) * 2000.0 / 180.0) / 20000.0 * 65535)); break;
    case 'T': if (d.length()) tone(pin, b.toInt(), d.toInt()); else tone(pin, b.toInt()); break;
    case 'N': noTone(pin); break;
    case 'M': pinMode(pin, b == "I" ? INPUT : b == "U" ? INPUT_PULLUP : OUTPUT); if (b != "O") watchD[pin] = 1; break;
    case 'R': watchA[pin] = true; break;
    case '?': out("HELLO esp32 " + WiFi.localIP().toString()); break;
  }
}

void loop() {
  if (!client || !client.connected()) { WiFiClient c = server.accept(); if (c) { client = c; out("HELLO esp32"); } }
  while (Serial.available()) { char ch = Serial.read(); if (ch == '\\n') { handle(usbLine); usbLine = ""; } else if (usbLine.length() < 60) usbLine += ch; }
  while (client && client.connected() && client.available()) { char ch = client.read(); if (ch == '\\n') { handle(netLine); netLine = ""; } else if (netLine.length() < 60) netLine += ch; }
  for (int p = 0; p < 40; p++) if (watchD[p]) { int v = digitalRead(p); if (v != lastD[p]) { lastD[p] = v; out("D" + String(p) + " " + String(v)); } }
  if (millis() - lastA > 50) { lastA = millis(); for (int p = 0; p < 40; p++) if (watchA[p]) out("A" + String(p) + " " + String(analogRead(p))); }
}
`;

  /* ---------------- script commands ---------------- */
  if (K && K.command) {
    K.command((rt, def, H) => {
      const { num, txt, E } = H;
      A.rts.add(rt);
      const need = n => { if (!A.conn) throw E('No board connected yet.', n, 'Open Tools › Arduino / ESP32 and press Connect (or use arduinoConnect from a key press or click).'); };
      const pinName = v => { const s = String(v).trim().toUpperCase(); return /^A\d+$/.test(s) ? s : String(parseInt(s, 10)); };
      def('arduinoConnect,connectArduino', () => { A.connectUSB().catch(e => rt.log('Arduino: ' + e.message, 'warn')); }, { global: true });
      def('arduinoWifi,connectESP32', (ctx, t, a, n) => { const host = txt(a, 0, 'arduinoWifi', 'the ESP32\'s address, like "192.168.1.42"', n); A.connectWifi(host, a[1]).catch(e => rt.log('ESP32: ' + e.message, 'warn')); }, { global: true });
      def('arduinoDisconnect', () => { A.disconnect(); }, { global: true });
      def('arduinoConnected', () => !!A.conn, { global: true });
      def('pinWrite,digitalWrite,pinOn', (ctx, t, a, n) => { need(n); A.send('W ' + pinName(a[0]) + ' ' + (a[1] === undefined || L.truthy(a[1]) ? 1 : 0)); }, { global: true });
      def('pinOff', (ctx, t, a, n) => { need(n); A.send('W ' + pinName(a[0]) + ' 0'); }, { global: true });
      def('pinPWM,analogWrite', (ctx, t, a, n) => { need(n); A.send('P ' + pinName(a[0]) + ' ' + Math.round(Math.max(0, Math.min(255, num(a, 1, 'pinPWM', 'a number from 0 to 255', n))))); }, { global: true });
      def('servo,servoAngle', (ctx, t, a, n) => { need(n); A.send('S ' + pinName(a[0]) + ' ' + Math.round(Math.max(0, Math.min(180, num(a, 1, 'servo', 'an angle from 0 to 180', n))))); }, { global: true });
      def('tone,beepPin', (ctx, t, a, n) => { need(n); A.send('T ' + pinName(a[0]) + ' ' + Math.round(num(a, 1, 'tone', 'a pitch (Hz), like 440', n)) + (a[2] === undefined ? '' : ' ' + Math.round(+a[2]))); }, { global: true });
      def('noTone', (ctx, t, a, n) => { need(n); A.send('N ' + pinName(a[0])); }, { global: true });
      def('pinMode', (ctx, t, a, n) => { need(n); const m = String(a[1] || 'input').toLowerCase(); A.send('M ' + pinName(a[0]) + ' ' + (m.startsWith('pull') ? 'U' : m.startsWith('out') ? 'O' : 'I')); }, { global: true });
      def('watchAnalog,readAnalog', (ctx, t, a, n) => { need(n); A.send('R ' + (/^a/i.test(String(a[0])) ? String(a[0]).toUpperCase() : 'A' + parseInt(a[0], 10))); }, { global: true });
      def('pinRead,digitalRead', (ctx, t, a) => { const v = A.values.get('D' + parseInt(a[0], 10)); return v === undefined ? 0 : v; }, { global: true });
      def('analogRead,analogValue', (ctx, t, a) => { const k = /^a/i.test(String(a[0])) ? String(a[0]).toUpperCase() : 'A' + parseInt(a[0], 10); const v = A.values.get(k); return v === undefined ? 0 : v; }, { global: true });
      def('arduinoSend', (ctx, t, a, n) => { need(n); A.send(txt(a, 0, 'arduinoSend', 'a line to send', n)); }, { global: true });
    });
    K.hook('dispose', rt => A.rts.delete(rt));
  }
  if (Fizz.Docs && Fizz.Docs.addCategory) {
    const C = (name, syntax, desc, example) => ({ name, syntax, desc, example, kind: 'command' }), F = (name, syntax, desc, example, returns) => ({ name, syntax, desc, example, kind: 'function', returns });
    Fizz.Docs.addCategory({ id: 'arduino', title: 'Arduino & ESP32', blurb: 'Control LEDs, servos, buzzers and read buttons and knobs on an Arduino Uno or ESP32. Upload the sketch from Tools › Arduino / ESP32 first. Board pins send messages: "pin 2 on", "pin 2 off", and anything the board prints.', items: [
      C('arduinoConnect', 'arduinoConnect', 'Connects a board by USB cable (asks which one). Run it from a key press or click.', 'when key pressed "u"\n    arduinoConnect\nend'),
      C('arduinoWifi', 'arduinoWifi "192.168.1.42"', 'Connects an ESP32 over Wi-Fi (desktop app).', 'when start\n    arduinoWifi "192.168.1.42"\nend'),
      F('arduinoConnected', 'arduinoConnected()', 'Is a board connected?', 'if arduinoConnected()\n    say "Board ready"\nend', 'yes/no'),
      C('pinWrite', 'pinWrite 13, on', 'Turns a pin on or off (an LED, a relay…).', 'when message "boom"\n    pinWrite 13, on\n    wait 0.5\n    pinWrite 13, off\nend'),
      C('pinPWM', 'pinPWM 9, 128', 'Half brightness / half speed (0 to 255).', 'pinPWM 9, 200'),
      C('servo', 'servo 9, 90', 'Turns a servo to an angle (0 to 180).', 'when message "door open"\n    servo 9, 160\nend'),
      C('tone', 'tone 8, 440, 200', 'Plays a beep on a buzzer: pitch in Hz, length in ms.', 'when message "coin"\n    tone 8, 880, 80\nend'),
      C('noTone', 'noTone 8', 'Stops the beep.', 'noTone 8'),
      C('pinMode', 'pinMode 2, "pullup"', 'Makes a pin an input to read a button ("input", "pullup" or "output"). Then you get messages "pin 2 on" / "pin 2 off".', 'when start\n    pinMode 2, "pullup"\nend\n\nwhen message "pin 2 off"\n    jump 2\nend'),
      C('watchAnalog', 'watchAnalog "A0"', 'Starts reading a knob or sensor on an analog pin.', 'when start\n    watchAnalog "A0"\nend'),
      F('analogRead', 'analogRead("A0")', 'The latest value of an analog pin (0–1023 on an Uno, 0–4095 on an ESP32).', 'when update\n    turn analogRead("A0") / 10 * delta\nend', 'number'),
      F('pinRead', 'pinRead(2)', 'The latest value of a watched pin (0 or 1).', 'if pinRead(2) == 0\n    say "Button down"\nend', 'number'),
      C('arduinoSend', 'arduinoSend "W 13 1"', 'Sends your own line to the board (for your own sketch code).', 'arduinoSend "HELLO"')
    ] });
  }

  /* ---------------- Tools › Arduino / ESP32 ---------------- */
  function openPanel() {
    const wrap = document.createElement('div'); wrap.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#0009;display:grid;place-items:center;font:600 14px Nunito,system-ui,sans-serif;color:#f4f5f8';
    const box = document.createElement('div'); box.style.cssText = 'width:min(760px,95vw);max-height:92vh;overflow:auto;background:#1f2127;border:1px solid #343844;border-radius:18px;padding:18px 20px';
    wrap.appendChild(box); document.body.appendChild(wrap);
    const el = (tag, css, text) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (text !== undefined) e.textContent = text; return e; };
    const btn = (text, fn, go) => { const b = el('button', 'border:0;border-radius:999px;padding:8px 14px;font:800 14px Nunito,sans-serif;cursor:pointer;color:#fff;background:' + (go ? '#2f8cff' : '#30343e'), text); b.onclick = fn; return b; };
    const h = el('h2', 'margin:0 0 4px;font:400 28px "Lilita One",sans-serif', '🔌 Arduino / ESP32');
    const st = el('div', 'margin:4px 0 10px;color:#b9bdc8');
    const row1 = el('div', 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0');
    const host = el('input', 'background:#15161a;border:1px solid #343844;border-radius:10px;padding:8px 10px;color:#fff;width:170px'); host.placeholder = 'ESP32 address, e.g. 192.168.1.42'; try { host.value = localStorage.getItem('fizz:espHost') || ''; } catch (e) { /* */ }
    const err = el('div', 'color:#ff8a95;min-height:18px');
    const run = async fn => { err.textContent = ''; try { await fn(); } catch (e) { err.textContent = e.message || String(e); } };
    row1.append(btn('🔌 Connect USB', () => run(() => A.connectUSB()), true), host, btn('📶 Connect Wi-Fi', () => run(() => { try { localStorage.setItem('fizz:espHost', host.value.trim()); } catch (e) { /* */ } return A.connectWifi(host.value); })), btn('Disconnect', () => A.disconnect()));
    const row2 = el('div', 'display:flex;gap:8px;flex-wrap:wrap;margin:8px 0');
    row2.append(el('span', 'align-self:center;color:#b9bdc8', 'Try it:'), btn('💡 LED 13 on', () => A.send('W 13 1')), btn('LED 13 off', () => A.send('W 13 0')), btn('🔊 Beep pin 8', () => A.send('T 8 880 150')), btn('↻ Servo 9 → 0°', () => A.send('S 9 0')), btn('Servo 9 → 180°', () => A.send('S 9 180')), btn('🎛️ Read A0', () => A.send('R A0')));
    const log = el('pre', 'background:#15161a;border-radius:12px;padding:10px;height:120px;overflow:auto;font:12px "JetBrains Mono",monospace;margin:6px 0 12px;white-space:pre-wrap');
    const tabs = el('div', 'display:flex;gap:6px;margin:6px 0'); const code = el('pre', 'background:#15161a;border-radius:12px;padding:10px;max-height:260px;overflow:auto;font:12px "JetBrains Mono",monospace;white-space:pre');
    let which = 'uno'; const show = w => { which = w; code.textContent = w === 'uno' ? A.SKETCH_UNO : A.SKETCH_ESP32; };
    tabs.append(el('b', 'align-self:center;margin-right:6px', 'Upload this to your board:'), btn('Arduino Uno', () => show('uno')), btn('ESP32', () => show('esp32')), btn('📋 Copy', () => { try { navigator.clipboard.writeText(which === 'uno' ? A.SKETCH_UNO : A.SKETCH_ESP32); err.textContent = 'Copied! Paste it into the Arduino IDE and press Upload.'; } catch (e) { err.textContent = 'Select the code and copy it.'; } }));
    const help = el('p', 'color:#b9bdc8', 'Then use the Arduino commands in your scripts (open the code help and look for "Arduino & ESP32"). Buttons on pins send messages like "pin 2 on". USB works in the desktop app and in Chrome or Edge; Wi-Fi works in the desktop app.');
    const close = btn('Close', () => { A.listeners.delete(draw); wrap.remove(); });
    box.append(h, st, row1, err, row2, log, tabs, code, help, close);
    const draw = () => { st.textContent = 'Board: ' + status(); log.textContent = A.log.slice(-60).join('\n') || 'Messages to and from the board show here.'; log.scrollTop = 1e9; };
    A.listeners.add(draw); draw(); show('uno');
    wrap.addEventListener('mousedown', e => { if (e.target === wrap) { A.listeners.delete(draw); wrap.remove(); } });
  }
  A.openPanel = openPanel;
  (Fizz.ToolMenu = Fizz.ToolMenu || []).push({ label: 'Arduino / ESP32', icon: '🔌', desc: 'Control LEDs, servos and buttons on a real board', action: openPanel });
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'arduino', fn: FizzArduinoModule });
FizzArduinoModule(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
