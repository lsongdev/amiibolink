# AmiiboLink

Cross-platform read-only BLE device inspector: native Web Bluetooth and Python/Bleak. Intended for identifying publicly exposed hardware capabilities and checking firmware compatibility without changing the device.

## Web

```sh
python3 -m http.server 8769 --bind 127.0.0.1
```

Open http://localhost:8769/ in Chrome or Edge on a Web Bluetooth-capable computer. Select your nearby device via the browser's chooser. Refresh repeats the read-only inspection without reconnecting; Export JSON saves the latest diagnostic report locally. No backend or bundler is needed.

## Python

```sh
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python client.py
# Optional human-readable output:
python client.py --format text
```

The CLI discovers matching device names, requires exactly one nearby match, and produces JSON. Close other apps connected to the device before scanning. The two clients share `profile.json`, which lists only the known public services and standardized information fields.

## Development

```sh
python3 -m unittest discover -s tests
node --test tests/web.test.mjs
```

See [protocol observations](docs/protocol.md) for confirmed findings and open questions. No firmware upgrades, NFC/card payload transfers, arbitrary GATT commands, or identity changes are implemented.
