import {inspect} from "./core.mjs";
const $ = id => document.getElementById(id);
let device;
let generation = 0;
const status = message => $("status").textContent = message;
const setBusy = value => {
  $("connect").disabled = value || !!device?.gatt.connected;
  $("disconnect").disabled = value || !device?.gatt.connected;
};
function row(container, label, value, present = false) {
  const item = document.createElement("div");
  item.className = "row";
  const left = document.createElement(container.tagName === "DL" ? "dt" : "span");
  const right = document.createElement(container.tagName === "DL" ? "dd" : "span");
  left.textContent = label;
  right.textContent = value;
  right.className = present ? "badge present" : "value";
  item.append(left, right);
  container.append(item);
}
function render(result) {
  const services = $("services"), info = $("information");
  services.replaceChildren();
  info.replaceChildren();
  for (const service of result.services) {
    row(services, service.name, service.status === "present" ? `Present · ${service.characteristics} attributes` : service.status, service.status === "present");
  }
  for (const [key, value] of Object.entries(result.information)) row(info, key, value ?? "Not exposed");
}
function disconnected() {
  generation++;
  status("Disconnected. Last inspection results are retained.");
  setBusy(false);
}
let profile;
try {
  const response = await fetch("./profile.json");
  if (!response.ok) throw Error("Cannot load device profile");
  profile = await response.json();
} catch (error) { status(error.message); $("connect").disabled = true; }
if (!navigator.bluetooth) { status("Web Bluetooth is unavailable. Use Chrome or Edge on a supported computer."); $("connect").disabled = true; }

$("connect").addEventListener("click", async () => {
  if (!profile) return;
  setBusy(true);
  const operation = ++generation;
  try {
    if (device) device.removeEventListener("gattserverdisconnected", disconnected);
    device = await navigator.bluetooth.requestDevice({
      filters: profile.names.map(name => ({name})),
      optionalServices: profile.services.map(s => s.uuid)
    });
    device.addEventListener("gattserverdisconnected", disconnected);
    $("device").textContent = device.name || "AmiiboLink";
    status("Connecting…");
    const server = await device.gatt.connect();
    status("Inspecting public services…");
    const result = await inspect(server, profile, device.name);
    if (operation !== generation || !server.connected) return;
    render(result);
    status("Connected · Inspection complete");
  } catch (error) {
    if (operation === generation) {
      status(error.name === "NotFoundError" ? "No device selected." : `Connection unavailable: ${error.message}`);
      if (device?.gatt.connected) device.gatt.disconnect();
    }
  } finally { setBusy(false); }
});
$("disconnect").addEventListener("click", () => {
  if (device?.gatt.connected) device.gatt.disconnect();
});
