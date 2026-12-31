"""Read-only BLE compatibility inspector for a user-selected nearby AmiiboLink."""
import argparse
import asyncio
import json
from datetime import datetime, timezone
from pathlib import Path

PROFILE = json.loads(Path(__file__).with_name("profile.json").read_text())


def decode_field(raw, format_):
    if format_ == "percent":
        return f"{raw[0]}%" if len(raw) == 1 and raw[0] <= 100 else None
    return bytes(raw).decode("utf-8", errors="replace").strip("\x00").strip() or None


def matches(name):
    return bool(name and name.casefold() in {n.casefold() for n in PROFILE["names"]})


def summarize_properties(characteristics):
    flags = ("read", "write", "write-without-response", "notify", "indicate")
    return {flag: sum(flag in char.properties for char in characteristics) for flag in flags}


def format_report(report):
    lines = [report["device"], f"Checked: {report['checked_at']}", "", "Public services"]
    for service in report["services"]:
        lines.append(f"  {service['name']}: {service['status']}")
        if service["status"] == "present":
            counts = ", ".join(f"{key}={value}" for key, value in service["capabilities"].items() if value)
            lines.append(f"    {service['characteristics']} characteristics" + (f" ({counts})" if counts else ""))
    lines.append("\nDevice information")
    for key, value in report["information"].items():
        lines.append(f"  {key}: {value if value is not None else 'Not exposed'}")
    return "\n".join(lines)


async def inspect(client, name):
    result = {"device": name, "checked_at": datetime.now(timezone.utc).isoformat(), "services": [], "information": {}}
    available = {}
    for spec in PROFILE["services"]:
        service = client.services.get_service(spec["uuid"])
        available[spec["name"]] = service
        result["services"].append({
            "name": spec["name"], "status": "present" if service else "not found",
            "characteristics": len(service.characteristics) if service else 0,
            "capabilities": summarize_properties(service.characteristics) if service else {},
        })
    for field in PROFILE["fields"]:
        service = available[field["service"]]
        char = service.get_characteristic(field["uuid"]) if service else None
        value = None
        if char and "read" in char.properties:
            try:
                value = decode_field(await asyncio.wait_for(client.read_gatt_char(char), 3), field["format"])
            except Exception:
                value = None
        result["information"][field["name"]] = value
    return result


async def main(timeout):
    from bleak import BleakClient, BleakScanner
    candidates = []
    for device, advertisement in (await BleakScanner.discover(timeout=timeout, return_adv=True)).values():
        name = advertisement.local_name or device.name
        if matches(name):
            candidates.append((device, name))
    if len(candidates) != 1:
        raise RuntimeError("No matching device found; wake your device and try again." if not candidates
                           else "Multiple matching devices found; move away from other devices and retry.")
    device, name = candidates[0]
    async with BleakClient(device, timeout=15) as client:
        return await inspect(client, name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--timeout", type=float, default=15, help="Scan seconds (1–60)")
    parser.add_argument("--format", choices=("json", "text"), default="json", help="Output format")
    args = parser.parse_args()
    if not 1 <= args.timeout <= 60:
        parser.error("--timeout must be between 1 and 60")
    try:
        report = asyncio.run(main(args.timeout))
        print(format_report(report) if args.format == "text" else json.dumps(report, ensure_ascii=False, indent=2))
    except Exception as error:
        parser.exit(1, f"Unable to inspect device: {error}\n")
