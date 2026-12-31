# Observed device interface

## Verified on the user's hardware (2026-12-31)

- Bluetooth Low Energy peripheral advertising the name `amiibolink`.
- Public GATT service: Nordic UART Service (NUS). Two characteristics were observed: one supports incoming writes and the other supports notifications. We inspected metadata only, not payloads.
- The standard Device Information service and Nordic DFU service were not exposed in ordinary operating mode. This does not exclude a separately documented update mode.
- The NFC reader reported NTAG215-compatible Type 2 behavior and a recognizable Amiibo product model. The UID changed between scans while the public model stayed consistent. That is evidence of a programmable device, not proof of the underlying chip type or authenticity.
- A WeChat mini-program connected to the device and displayed mode settings. More than one management app appears compatible; the exact firmware revision is still unidentified.

## Architecture and evidence

The transport is BLE GATT/Nordic UART, not HTTP. The serial-style service is a transport: the application protocol is firmware-specific. Community reports indicate several device variants and a framed binary request/response design. These observations do not establish the exact hardware revision, firmware compatibility, or an authorized alternative firmware update path.

No firmware or configuration was changed during inspection. The clients in this repository only enumerate known public services and read standardized device and battery fields when present. No card data, unique device IDs, proprietary command payloads, or credentials are collected.

## Sources

- [Nordic UART Service](https://docs.nordicsemi.com/r/bundle/nrf5_sdk_v17.1.1/page/ble_sdk_app_nus_eval.html): known service and transport characteristics.
- [Nordic nRF52832](https://www.nordicsemi.com/Products/nRF52832): candidate SoC based on similar hardware, not confirmed in this unit.
- [NXP NTAG213/215/216](https://www.nxp.com/products/NTAG213_215_216): genuine chip characteristics.
- [Espruino](https://github.com/espruino/Espruino): a general-purpose open-source firmware project; exact board support requires verification.
- [AmiLoop firmware upgrade documentation](https://www.yuque.com/amiibolink/wz1ulh/uvbsckebc1bnlh8y): legacy product-family document; matching hardware, update package, and bootloader not verified.
- [Chrome Web Bluetooth](https://developer.chrome.com/docs/capabilities/bluetooth) and [Bleak](https://bleak.readthedocs.io/en/stable/): client APIs.

## Open questions

- Exact board revision, running firmware, and manufacturer.
- Whether the vendor exposes an official version/status API in its currently installed firmware.
- Whether a compatible, supported OTA path exists for general-purpose firmware.
