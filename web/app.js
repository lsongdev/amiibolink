import {inspect} from "./core.mjs";
const $ = id => document.getElementById(id);
let device;
let generation = 0;
let lastReport = null;
let busy = false;
const status = message => $("status").textContent = message;
const setBusy = value => {
  busy = value;
  const connected = !!device?.gatt.connected;
  $("connect").disabled = !profile || !navigator.bluetooth || value || connected;
  $("refresh").disabled = value || !connected;
  $("disconnect").disabled = value || !connected;
  $("export").disabled = !lastReport;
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
    row(services, service.name, service.status === "present" ? `Present · ${service.characteristics} characteristics` : service.status, service.status === "present");
    if (service.status === "present") {
      const flags = Object.entries(service.capabilities).filter(([, count]) => count);
      if (flags.length) {
        const detail = document.createElement("p");
        detail.className = "capabilities";
        detail.textContent = flags.map(([name, count]) => `${name}: ${count}`).join(" · ");
        services.append(detail);
      }
    }
  }
  for (const [key, value] of Object.entries(result.information)) row(info, key, value ?? "Not exposed");
  lastReport = result;
  $("checked").textContent = "Last inspected: " + new Date(result.checked_at).toLocaleString();
  $("export").disabled = false;
}

async function refresh(server, operation) {
  status("Inspecting public services…");
  const result = await inspect(server, profile, device.name);
  if (operation !== generation || !server.connected) return;
  render(result);
  status("Connected · Inspection complete");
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
  if (!profile || busy) return;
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
    await refresh(server, operation);
  } catch (error) {
    if (operation === generation) {
      status(error.name === "NotFoundError" ? "No device selected." : `Connection unavailable: ${error.message}`);
      if (device?.gatt.connected) device.gatt.disconnect();
    }
  } finally { if (operation === generation) setBusy(false); }
});
$("disconnect").addEventListener("click", () => {
  if (device?.gatt.connected) device.gatt.disconnect();
});

$("refresh").addEventListener("click", async () => {
  if (busy || !device?.gatt.connected) return;
  const operation = ++generation;
  setBusy(true);
  try {
    await refresh(device.gatt, operation);
  } catch (error) {
    if (operation === generation) status("Inspection unavailable: " + error.message);
  } finally { if (operation === generation) setBusy(false); }
});
$("export").addEventListener("click", () => {
  if (!lastReport) return;
  const blob = new Blob([JSON.stringify(lastReport, null, 2)], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "amiibolink-diagnostics.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
