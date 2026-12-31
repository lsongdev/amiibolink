export function decodeField(view, format) {
  const data = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
  if (format === "percent") return data.length === 1 && data[0] <= 100 ? `${data[0]}%` : null;
  return new TextDecoder().decode(data).replace(/\0+$/g, "").trim() || null;
}

export function summarizeProperties(characteristics) {
  const keys = {read: "read", write: "write", "write-without-response": "writeWithoutResponse", notify: "notify", indicate: "indicate"};
  return Object.fromEntries(Object.entries(keys).map(([label, key]) => [
    label, characteristics.filter(c => c.properties?.[key]).length
  ]));
}

export async function inspect(server, profile, name) {
  const result = {device: name, checked_at: new Date().toISOString(), services: [], information: {}};
  const available = new Map();
  for (const spec of profile.services) {
    try {
      const service = await server.getPrimaryService(spec.uuid);
      available.set(spec.name, service);
      const chars = await service.getCharacteristics();
      result.services.push({name: spec.name, status: "present", characteristics: chars.length, capabilities: summarizeProperties(chars)});
    } catch (err) {
      result.services.push({name: spec.name, status: err.name === "NotFoundError" ? "not found" : "unavailable", characteristics: 0, capabilities: {}});
    }
  }
  for (const field of profile.fields) {
    let value = null;
    try {
      const service = available.get(field.service);
      const characteristic = service && await service.getCharacteristic(field.uuid);
      if (characteristic?.properties.read) value = decodeField(await characteristic.readValue(), field.format);
    } catch {}
    result.information[field.name] = value;
  }
  return result;
}
