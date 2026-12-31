import asyncio
import unittest
from client import decode_field, inspect, matches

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
