import asyncio
import unittest
from client import decode_field, inspect, matches, summarize_properties, format_report
from types import SimpleNamespace

class EmptyServices:
    def get_service(self, uuid):
        return None

class FakeClient:
    services = EmptyServices()

    async def read_gatt_char(self, char):
        raise AssertionError("No characteristic should be read")

class Tests(unittest.TestCase):
    def test_decode(self):
        self.assertEqual(decode_field(b"Example\0", "text"), "Example")
        self.assertEqual(decode_field(bytes([42]), "percent"), "42%")
        self.assertIsNone(decode_field(bytes([255]), "percent"))

    def test_name_filter(self):
        self.assertTrue(matches("amiibolink"))
        self.assertFalse(matches("other device"))

    def test_missing_services(self):
        result = asyncio.run(inspect(FakeClient(), "amiibolink"))
        self.assertTrue(all(s["status"] == "not found" for s in result["services"]))
        self.assertTrue(all(v is None for v in result["information"].values()))

    def test_metadata_only_with_nus(self):
        chars = [SimpleNamespace(properties=["write", "write-without-response"]),
                 SimpleNamespace(properties=["notify"])]
        service = SimpleNamespace(characteristics=chars)
        client = FakeClient()
        client.services = SimpleNamespace(get_service=lambda uuid: service if uuid.startswith("6e400001") else None)
        report = asyncio.run(inspect(client, "amiibolink"))
        first = report["services"][0]
        self.assertEqual(first["capabilities"]["notify"], 1)
        self.assertEqual(first["capabilities"]["write"], 1)
        self.assertEqual(first["capabilities"]["read"], 0)
        self.assertIn("Not exposed", format_report(report))
