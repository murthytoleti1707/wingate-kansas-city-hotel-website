import importlib
import os
import sys
import tempfile
import unittest
from datetime import datetime, timedelta
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class HotelAppSmokeTest(unittest.TestCase):
  @classmethod
  def setUpClass(cls):
    cls.temp_dir = tempfile.TemporaryDirectory()
    os.environ["HOTEL_DB_PATH"] = str(Path(cls.temp_dir.name) / "test.db")
    os.environ["HOTEL_ARCHIVE_DIR"] = str(Path(cls.temp_dir.name) / "archives")

    sys.path.insert(0, str(ROOT))
    if "app" in sys.modules:
      del sys.modules["app"]
    cls.app_module = importlib.import_module("app")
    cls.app_module.app.config["TESTING"] = True

  @classmethod
  def tearDownClass(cls):
    cls.temp_dir.cleanup()

  def setUp(self):
    self.client = self.app_module.app.test_client()

  def login(self, role, username, password):
    response = self.client.post("/api/login", json={
      "role": role,
      "username": username,
      "password": password
    })
    self.assertEqual(response.status_code, 200, response.get_data(as_text=True))
    return response.get_json()

  def test_end_to_end_hotel_flows(self):
    admin = self.login("admin", "admin", "admin")
    self.assertEqual(admin["hotelName"], "Wingate Kansas City")

    response = self.client.post("/api/admin/change-password", json={
      "currentPassword": "admin",
      "newPassword": "adminpass1"
    })
    self.assertEqual(response.status_code, 200, response.get_data(as_text=True))

    relogin_client = self.app_module.app.test_client()
    response = relogin_client.post("/api/login", json={
      "role": "admin",
      "username": "admin",
      "password": "adminpass1"
    })
    self.assertEqual(response.status_code, 200, response.get_data(as_text=True))

    response = self.client.post("/api/hotels", json={
      "name": "Wingate Test 2",
      "code": "wingate-test-2"
    })
    self.assertEqual(response.status_code, 201, response.get_data(as_text=True))
    hotel2 = response.get_json()

    response = self.client.get("/api/hotels")
    self.assertEqual(response.status_code, 200)
    hotels = response.get_json()
    hotel1 = next(hotel for hotel in hotels if hotel["code"] == "wingate-kansas-city")

    for role, username in [("manager", "mgr2"), ("frontdesk", "fd2")]:
      response = self.client.post("/api/users", json={
        "role": role,
        "username": username,
        "password": "password1",
        "hotelId": hotel2["id"]
      })
      self.assertEqual(response.status_code, 201, response.get_data(as_text=True))

    response = self.client.post("/api/rates", json={
      "defaults": [
        {"roomType": "King Size", "nightlyRate": 100},
        {"roomType": "Two Beds", "nightlyRate": 120}
      ]
    })
    self.assertEqual(response.status_code, 200, response.get_data(as_text=True))

    response = self.client.post("/api/admin/hotel-context", json={"hotelId": hotel2["id"]})
    self.assertEqual(response.status_code, 200, response.get_data(as_text=True))

    response = self.client.post("/api/rates", json={
      "defaults": [{"roomType": "King Size", "nightlyRate": 200}]
    })
    self.assertEqual(response.status_code, 200, response.get_data(as_text=True))

    check_in = self.app_module.today_iso()
    check_out = check_in
    response = self.client.post("/api/bookings", json={
      "guestName": "Test Guest",
      "guestPhone": "5551112222",
      "marketSource": "Misc Marketplace",
      "roomType": "King Size",
      "roomNo": "100",
      "occupantCount": 2,
      "nightlyRate": 200,
      "checkInDate": check_in,
      "checkOutDate": check_out
    })
    self.assertEqual(response.status_code, 201, response.get_data(as_text=True))
    booking = response.get_json()
    self.assertEqual(booking["market_source"], "Misc Marketplace")
    self.assertGreater(booking["tax_total"], 0)
    self.assertGreater(booking["reservation_total"], booking["room_total"])

    response = self.client.post(f"/api/bookings/{booking['id']}/charges", json={
      "description": "Pet fee",
      "amount": 25
    })
    self.assertEqual(response.status_code, 201, response.get_data(as_text=True))
    charged_booking = response.get_json()["booking"]
    self.assertEqual(charged_booking["charge_total"], 25)
    self.assertTrue(any(charge["description"] == "Pet fee" for charge in charged_booking["charges"]))

    response = self.client.post(f"/api/bookings/{booking['id']}/update", json={
      "checkInDate": check_in,
      "checkOutDate": check_out,
      "roomType": "Two Beds",
      "roomNo": "101"
    })
    self.assertEqual(response.status_code, 200, response.get_data(as_text=True))
    updated_booking = response.get_json()
    self.assertEqual(updated_booking["room_type"], "Two Beds")
    self.assertEqual(updated_booking["room_no"], "101")
    booking = updated_booking

    response = self.client.post(f"/api/bookings/{booking['id']}/checkin")
    self.assertEqual(response.status_code, 200, response.get_data(as_text=True))

    response = self.client.post(f"/api/bookings/{booking['id']}/checkout")
    self.assertEqual(response.status_code, 409)

    response = self.client.post("/api/payments", json={
      "bookingId": booking["id"],
      "amount": booking["estimated_balance"],
      "method": "Cash",
      "addon": "None"
    })
    self.assertEqual(response.status_code, 201, response.get_data(as_text=True))

    response = self.client.get("/api/rooms")
    self.assertEqual(response.status_code, 200, response.get_data(as_text=True))
    room_101 = next(room for room in response.get_json() if room["room_no"] == "101")
    self.assertEqual(room_101["status"], "Occupied Clean")

    response = self.client.get("/api/stats")
    self.assertEqual(response.status_code, 200)
    stats = response.get_json()
    self.assertEqual(stats["departuresToday"], 1)

    extended_check_out = (datetime.strptime(check_in, "%Y-%m-%d") + timedelta(days=2)).strftime("%Y-%m-%d")
    response = self.client.post(f"/api/bookings/{booking['id']}/extend", json={
      "checkOutDate": extended_check_out
    })
    self.assertEqual(response.status_code, 200, response.get_data(as_text=True))
    extended_booking = response.get_json()

    response = self.client.get("/api/stats")
    self.assertEqual(response.status_code, 200)
    stats = response.get_json()
    self.assertEqual(stats["departuresToday"], 0)

    response = self.client.post(f"/api/bookings/{booking['id']}/checkout")
    self.assertEqual(response.status_code, 409)

    response = self.client.post("/api/payments", json={
      "bookingId": booking["id"],
      "amount": extended_booking["estimated_balance"],
      "method": "Cash",
      "addon": "None"
    })
    self.assertEqual(response.status_code, 201, response.get_data(as_text=True))

    response = self.client.post(f"/api/bookings/{booking['id']}/taxes", json={
      "taxes": [{"taxId": tax["id"], "enabled": False} for tax in extended_booking["taxes"]]
    })
    self.assertEqual(response.status_code, 200, response.get_data(as_text=True))

    response = self.client.post(f"/api/bookings/{booking['id']}/checkout")
    self.assertEqual(response.status_code, 200, response.get_data(as_text=True))

    response = self.client.get("/api/rooms")
    self.assertEqual(response.status_code, 200, response.get_data(as_text=True))
    room_101 = next(room for room in response.get_json() if room["room_no"] == "101")
    self.assertEqual(room_101["status"], "Vacant Dirty")

    response = self.client.post("/api/rooms/101/status", json={"status": "Vacant Clean"})
    self.assertEqual(response.status_code, 200, response.get_data(as_text=True))

    response = self.client.get("/api/stats")
    self.assertEqual(response.status_code, 200)
    stats = response.get_json()
    self.assertGreaterEqual(stats["availableRooms"], 1)

    response = self.client.get("/api/stats")
    self.assertEqual(response.status_code, 200)
    stats = response.get_json()
    self.assertEqual(stats["departuresToday"], 0)
    self.assertEqual(stats["checkedOut"], 1)

    manager_client = self.app_module.app.test_client()
    response = manager_client.post("/api/login", json={
      "role": "manager",
      "username": "mgr2",
      "password": "password1"
    })
    self.assertEqual(response.status_code, 200, response.get_data(as_text=True))
    response = manager_client.get(f"/api/reports/monthly?month={check_in[:7]}")
    self.assertEqual(response.status_code, 200, response.get_data(as_text=True))
    response = manager_client.post("/api/hotels", json={"name": "Nope Hotel", "code": "nope-hotel"})
    self.assertEqual(response.status_code, 403)

    frontdesk_client = self.app_module.app.test_client()
    response = frontdesk_client.post("/api/login", json={
      "role": "frontdesk",
      "username": "fd2",
      "password": "password1"
    })
    self.assertEqual(response.status_code, 200, response.get_data(as_text=True))
    response = frontdesk_client.get(f"/api/rates?month={check_in[:7]}")
    self.assertEqual(response.status_code, 200, response.get_data(as_text=True))
    response = frontdesk_client.post("/api/rates", json={
      "defaults": [{"roomType": "King Size", "nightlyRate": 300}]
    })
    self.assertEqual(response.status_code, 403)
    response = frontdesk_client.get(f"/api/reports/monthly?month={check_in[:7]}")
    self.assertEqual(response.status_code, 403)

    response = self.client.post("/api/admin/hotel-context", json={"hotelId": hotel1["id"]})
    self.assertEqual(response.status_code, 200, response.get_data(as_text=True))
    response = self.client.post("/api/bookings", json={
      "guestName": "Wingate Guest",
      "guestPhone": "5553334444",
      "roomType": "Two Beds",
      "roomNo": "101",
      "occupantCount": 1,
      "nightlyRate": 120,
      "checkInDate": check_in,
      "checkOutDate": check_out
    })
    self.assertEqual(response.status_code, 201, response.get_data(as_text=True))

    response = frontdesk_client.get("/api/bookings")
    self.assertEqual(response.status_code, 200)
    bookings = response.get_json()
    self.assertTrue(all(booking["hotel_id"] == hotel2["id"] for booking in bookings))

    response = self.client.post("/api/bookings", json={
      "guestName": "Cancel Guest",
      "guestPhone": "5557778888",
      "roomType": "King Size",
      "roomNo": "102",
      "occupantCount": 1,
      "nightlyRate": 110,
      "checkInDate": check_in,
      "checkOutDate": check_out
    })
    self.assertEqual(response.status_code, 201, response.get_data(as_text=True))
    cancel_booking = response.get_json()

    response = self.client.post(f"/api/bookings/{cancel_booking['id']}/cancel")
    self.assertEqual(response.status_code, 200, response.get_data(as_text=True))
    self.assertEqual(response.get_json()["status"], "Canceled")

    response = self.client.get("/api/bookings")
    self.assertEqual(response.status_code, 200)
    active_ids = {booking["id"] for booking in response.get_json()}
    self.assertNotIn(cancel_booking["id"], active_ids)

    response = self.client.get("/api/bookings/cancellations")
    self.assertEqual(response.status_code, 200)
    canceled_ids = {booking["id"] for booking in response.get_json()}
    self.assertIn(cancel_booking["id"], canceled_ids)


if __name__ == "__main__":
  unittest.main()
