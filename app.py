import os
import sqlite3
import csv
from datetime import datetime, timedelta
from functools import wraps
from pathlib import Path
from zoneinfo import ZoneInfo

from flask import Flask, jsonify, request, send_from_directory, session
from werkzeug.security import check_password_hash, generate_password_hash

try:
  from openpyxl import Workbook
except ImportError:
  Workbook = None


BASE_DIR = Path(__file__).resolve().parent
DB_PATH = Path(os.getenv("HOTEL_DB_PATH", str(BASE_DIR / "hotel.db")))
ARCHIVE_DIR = Path(os.getenv("HOTEL_ARCHIVE_DIR", str(BASE_DIR / "archives")))
ARCHIVE_RETENTION_DAYS = 30
ARCHIVE_CHECK_INTERVAL_SECONDS = 3600
LAST_ARCHIVE_CHECK_AT = None
APP_TIMEZONE = ZoneInfo(os.getenv("APP_TIMEZONE", "America/New_York"))


def load_env_file():
  env_path = BASE_DIR / ".env"
  if not env_path.exists():
    return
  for raw_line in env_path.read_text(encoding="utf-8").splitlines():
    line = raw_line.strip()
    if not line or line.startswith("#") or "=" not in line:
      continue
    key, value = line.split("=", 1)
    key = key.strip()
    value = value.strip().strip('"').strip("'")
    if key and key not in os.environ:
      os.environ[key] = value


load_env_file()


app = Flask(__name__, static_folder=".", static_url_path="")
app.config["SECRET_KEY"] = os.getenv("APP_SECRET_KEY", "replace-this-in-production")
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["SESSION_COOKIE_SECURE"] = os.getenv("SESSION_COOKIE_SECURE", "false").lower() == "true"


def get_db():
  DB_PATH.parent.mkdir(parents=True, exist_ok=True)
  conn = sqlite3.connect(DB_PATH)
  conn.row_factory = sqlite3.Row
  return conn


def create_default_user(conn, role, username, password):
  hashed_password = generate_password_hash(password)
  conn.execute(
    """
    INSERT INTO users (role, username, password_hash, created_at)
    VALUES (?, ?, ?, ?)
    """,
    (role, username, hashed_password, datetime.utcnow().isoformat())
  )


def init_db():
  schema = (BASE_DIR / "schema.sql").read_text(encoding="utf-8")
  conn = get_db()
  conn.executescript(schema)

  defaults = [
    ("admin", "admin", "admin"),
    ("frontdesk", "frontdesk", "frontdesk"),
    ("manager", "manager", "manager")
  ]

  for role, username, password in defaults:
    exists = conn.execute("SELECT id FROM users WHERE role = ? LIMIT 1", (role,)).fetchone()
    if not exists:
      create_default_user(conn, role, username, password)

  conn.commit()
  conn.close()


def current_user():
  user_id = session.get("user_id")
  if not user_id:
    return None
  conn = get_db()
  user = conn.execute(
    "SELECT id, role, username FROM users WHERE id = ?",
    (user_id,)
  ).fetchone()
  conn.close()
  return user


def login_required(handler):
  @wraps(handler)
  def wrapper(*args, **kwargs):
    user = current_user()
    if not user:
      return jsonify({"error": "Unauthorized"}), 401
    return handler(user, *args, **kwargs)

  return wrapper


def roles_required(allowed_roles):
  def decorator(handler):
    @wraps(handler)
    def wrapper(user, *args, **kwargs):
      if user["role"] not in allowed_roles:
        return jsonify({"error": "Forbidden"}), 403
      return handler(user, *args, **kwargs)

    return wrapper

  return decorator


def parse_iso_date(date_value):
  try:
    datetime.strptime(date_value, "%Y-%m-%d")
    return True
  except ValueError:
    return False


def archive_old_data(force=False):
  global LAST_ARCHIVE_CHECK_AT
  now = datetime.now(APP_TIMEZONE)
  if not force and LAST_ARCHIVE_CHECK_AT and (now - LAST_ARCHIVE_CHECK_AT).total_seconds() < ARCHIVE_CHECK_INTERVAL_SECONDS:
    return {"archived": False, "reason": "throttled"}

  LAST_ARCHIVE_CHECK_AT = now
  cutoff = now - timedelta(days=ARCHIVE_RETENTION_DAYS)
  cutoff_iso = cutoff.isoformat()

  conn = get_db()
  old_bookings = conn.execute(
    """
    SELECT id, guest_name, guest_phone, room_type, room_no, check_in_date, check_out_date, status, created_at
    FROM bookings
    WHERE created_at < ?
    ORDER BY id
    """,
    (cutoff_iso,)
  ).fetchall()

  booking_ids = [row["id"] for row in old_bookings]
  if booking_ids:
    placeholders = ",".join("?" for _ in booking_ids)
    old_payments = conn.execute(
      f"""
      SELECT id, booking_id, amount, method, addon, created_at
      FROM payments
      WHERE created_at < ? OR booking_id IN ({placeholders})
      ORDER BY id
      """,
      [cutoff_iso, *booking_ids]
    ).fetchall()
  else:
    old_payments = conn.execute(
      """
      SELECT id, booking_id, amount, method, addon, created_at
      FROM payments
      WHERE created_at < ?
      ORDER BY id
      """,
      (cutoff_iso,)
    ).fetchall()

  if not old_bookings and not old_payments:
    conn.close()
    return {"archived": False, "reason": "no_old_data"}

  ARCHIVE_DIR.mkdir(parents=True, exist_ok=True)
  timestamp = now.strftime("%Y%m%d_%H%M%S")
  archive_name = f"hotel_archive_{timestamp}.xlsx" if Workbook else f"hotel_archive_{timestamp}.csv"

  if Workbook:
    archive_path = ARCHIVE_DIR / archive_name
    workbook = Workbook()
    bookings_sheet = workbook.active
    bookings_sheet.title = "Bookings"
    bookings_sheet.append(["id", "guest_name", "guest_phone", "room_type", "room_no", "check_in_date", "check_out_date", "status", "created_at"])
    for row in old_bookings:
      bookings_sheet.append([
        row["id"],
        row["guest_name"],
        row["guest_phone"],
        row["room_type"],
        row["room_no"],
        row["check_in_date"],
        row["check_out_date"],
        row["status"],
        row["created_at"]
      ])

    payments_sheet = workbook.create_sheet(title="Payments")
    payments_sheet.append(["id", "booking_id", "amount", "method", "addon", "created_at"])
    for row in old_payments:
      payments_sheet.append([
        row["id"],
        row["booking_id"],
        row["amount"],
        row["method"],
        row["addon"],
        row["created_at"]
      ])
    workbook.save(archive_path)
  else:
    archive_path = ARCHIVE_DIR / archive_name
    with archive_path.open("w", newline="", encoding="utf-8") as out_file:
      writer = csv.writer(out_file)
      writer.writerow(["BOOKINGS"])
      writer.writerow(["id", "guest_name", "guest_phone", "room_type", "room_no", "check_in_date", "check_out_date", "status", "created_at"])
      for row in old_bookings:
        writer.writerow([
          row["id"],
          row["guest_name"],
          row["guest_phone"],
          row["room_type"],
          row["room_no"],
          row["check_in_date"],
          row["check_out_date"],
          row["status"],
          row["created_at"]
        ])
      writer.writerow([])
      writer.writerow(["PAYMENTS"])
      writer.writerow(["id", "booking_id", "amount", "method", "addon", "created_at"])
      for row in old_payments:
        writer.writerow([
          row["id"],
          row["booking_id"],
          row["amount"],
          row["method"],
          row["addon"],
          row["created_at"]
        ])

  payment_ids = [row["id"] for row in old_payments]
  if payment_ids:
    placeholders = ",".join("?" for _ in payment_ids)
    conn.execute(f"DELETE FROM payments WHERE id IN ({placeholders})", payment_ids)

  if booking_ids:
    placeholders = ",".join("?" for _ in booking_ids)
    conn.execute(f"DELETE FROM bookings WHERE id IN ({placeholders})", booking_ids)

  conn.commit()
  conn.close()
  return {
    "archived": True,
    "archiveFile": archive_name,
    "archiveType": "xlsx" if Workbook else "csv",
    "bookingsArchived": len(old_bookings),
    "paymentsArchived": len(old_payments)
  }


@app.before_request
def auto_archive_task():
  if request.path.startswith("/api/"):
    try:
      archive_old_data(force=False)
    except Exception:
      # Keep API responsive even if archival fails; manual endpoint can be used to retry.
      pass


@app.route("/")
def home():
  return send_from_directory(BASE_DIR, "index.html")


@app.post("/api/login")
def login():
  payload = request.get_json(silent=True) or {}
  role = (payload.get("role") or "").strip()
  username = (payload.get("username") or "").strip()
  password = payload.get("password") or ""

  if not role or not username or not password:
    return jsonify({"error": "Role, username and password are required"}), 400

  conn = get_db()
  user = conn.execute(
    "SELECT id, role, username, password_hash FROM users WHERE role = ? AND username = ? LIMIT 1",
    (role, username)
  ).fetchone()
  conn.close()

  if not user or not check_password_hash(user["password_hash"], password):
    return jsonify({"error": "Invalid credentials"}), 401

  session.clear()
  session["user_id"] = user["id"]
  return jsonify({"id": user["id"], "role": user["role"], "username": user["username"]})


@app.post("/api/logout")
def logout():
  session.clear()
  return jsonify({"ok": True})


@app.get("/api/me")
@login_required
def me(user):
  return jsonify({"id": user["id"], "role": user["role"], "username": user["username"]})


@app.post("/api/admin/archive/run")
@login_required
@roles_required({"admin"})
def run_archive(user):
  result = archive_old_data(force=True)
  return jsonify(result)


@app.post("/api/users")
@login_required
@roles_required({"admin"})
def create_user(user):
  payload = request.get_json(silent=True) or {}
  role = (payload.get("role") or "").strip()
  username = (payload.get("username") or "").strip()
  password = payload.get("password") or ""

  if role not in {"frontdesk", "manager"}:
    return jsonify({"error": "Role must be frontdesk or manager"}), 400
  if len(username) < 3:
    return jsonify({"error": "Username must be at least 3 characters"}), 400
  if len(password) < 8:
    return jsonify({"error": "Password must be at least 8 characters"}), 400

  conn = get_db()
  existing = conn.execute(
    "SELECT id FROM users WHERE username = ? LIMIT 1",
    (username,)
  ).fetchone()
  if existing:
    conn.close()
    return jsonify({"error": "Username already exists"}), 409

  cursor = conn.execute(
    """
    INSERT INTO users (role, username, password_hash, created_at)
    VALUES (?, ?, ?, ?)
    """,
    (role, username, generate_password_hash(password), datetime.utcnow().isoformat())
  )
  conn.commit()
  user_id = cursor.lastrowid
  row = conn.execute(
    "SELECT id, role, username, created_at FROM users WHERE id = ?",
    (user_id,)
  ).fetchone()
  conn.close()
  return jsonify(dict(row)), 201


@app.get("/api/bookings")
@login_required
def list_bookings(user):
  conn = get_db()
  bookings = conn.execute(
    """
    SELECT id, guest_name, guest_phone, room_type, room_no, check_in_date, check_out_date, status, created_at
    FROM bookings
    ORDER BY id DESC
    """
  ).fetchall()
  conn.close()
  return jsonify([dict(row) for row in bookings])


@app.post("/api/bookings")
@login_required
@roles_required({"admin", "frontdesk", "manager"})
def create_booking(user):
  payload = request.get_json(silent=True) or {}
  guest_name = (payload.get("guestName") or "").strip()
  guest_phone = (payload.get("guestPhone") or "").strip()
  room_type = (payload.get("roomType") or "").strip()
  room_no = (payload.get("roomNo") or "").strip()
  check_in_date = (payload.get("checkInDate") or "").strip()
  check_out_date = (payload.get("checkOutDate") or "").strip()

  if not all([guest_name, guest_phone, room_type, room_no, check_in_date, check_out_date]):
    return jsonify({"error": "All booking fields are required"}), 400
  if not parse_iso_date(check_in_date) or not parse_iso_date(check_out_date):
    return jsonify({"error": "Date format must be YYYY-MM-DD"}), 400
  if check_out_date < check_in_date:
    return jsonify({"error": "Check-out date cannot be before check-in date"}), 400

  conn = get_db()
  room_conflict = conn.execute(
    """
    SELECT id FROM bookings
    WHERE room_no = ? AND status != 'Checked-out'
    LIMIT 1
    """,
    (room_no,)
  ).fetchone()
  if room_conflict:
    conn.close()
    return jsonify({"error": f"Room {room_no} is already assigned to an active stay"}), 409

  cursor = conn.execute(
    """
    INSERT INTO bookings (
      guest_name, guest_phone, room_type, room_no, check_in_date, check_out_date, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'Reserved', ?)
    """,
    (
      guest_name,
      guest_phone,
      room_type,
      room_no,
      check_in_date,
      check_out_date,
      datetime.utcnow().isoformat()
    )
  )
  conn.commit()
  booking_id = cursor.lastrowid
  row = conn.execute(
    """
    SELECT id, guest_name, guest_phone, room_type, room_no, check_in_date, check_out_date, status, created_at
    FROM bookings WHERE id = ?
    """,
    (booking_id,)
  ).fetchone()
  conn.close()
  return jsonify(dict(row)), 201


@app.post("/api/bookings/<int:booking_id>/checkin")
@login_required
@roles_required({"admin", "frontdesk", "manager"})
def checkin_booking(user, booking_id):
  conn = get_db()
  booking = conn.execute("SELECT id, status FROM bookings WHERE id = ?", (booking_id,)).fetchone()
  if not booking:
    conn.close()
    return jsonify({"error": "Booking not found"}), 404
  if booking["status"] == "Checked-out":
    conn.close()
    return jsonify({"error": "Booking already checked-out"}), 409

  conn.execute("UPDATE bookings SET status = 'Checked-in' WHERE id = ?", (booking_id,))
  conn.commit()
  conn.close()
  return jsonify({"ok": True})


@app.post("/api/bookings/<int:booking_id>/checkout")
@login_required
@roles_required({"admin", "frontdesk", "manager"})
def checkout_booking(user, booking_id):
  conn = get_db()
  booking = conn.execute("SELECT id, status FROM bookings WHERE id = ?", (booking_id,)).fetchone()
  if not booking:
    conn.close()
    return jsonify({"error": "Booking not found"}), 404
  if booking["status"] == "Checked-out":
    conn.close()
    return jsonify({"error": "Booking already checked-out"}), 409

  conn.execute("UPDATE bookings SET status = 'Checked-out' WHERE id = ?", (booking_id,))
  conn.commit()
  conn.close()
  return jsonify({"ok": True})


@app.post("/api/bookings/<int:booking_id>/extend")
@login_required
@roles_required({"admin", "frontdesk", "manager"})
def extend_booking(user, booking_id):
  payload = request.get_json(silent=True) or {}
  new_check_out_date = (payload.get("checkOutDate") or "").strip()
  if not parse_iso_date(new_check_out_date):
    return jsonify({"error": "Date format must be YYYY-MM-DD"}), 400

  conn = get_db()
  booking = conn.execute(
    """
    SELECT id, status, check_in_date, check_out_date
    FROM bookings
    WHERE id = ?
    """,
    (booking_id,)
  ).fetchone()
  if not booking:
    conn.close()
    return jsonify({"error": "Booking not found"}), 404
  if booking["status"] != "Checked-in":
    conn.close()
    return jsonify({"error": "Only in-house (checked-in) reservations can be edited"}), 409
  if new_check_out_date <= booking["check_out_date"]:
    conn.close()
    return jsonify({"error": "New check-out date must be later than current check-out date"}), 400
  if new_check_out_date < booking["check_in_date"]:
    conn.close()
    return jsonify({"error": "Check-out date cannot be before check-in date"}), 400

  conn.execute(
    "UPDATE bookings SET check_out_date = ? WHERE id = ?",
    (new_check_out_date, booking_id)
  )
  conn.commit()
  row = conn.execute(
    """
    SELECT id, guest_name, guest_phone, room_type, room_no, check_in_date, check_out_date, status, created_at
    FROM bookings WHERE id = ?
    """,
    (booking_id,)
  ).fetchone()
  conn.close()
  return jsonify(dict(row))


@app.get("/api/payments")
@login_required
def list_payments(user):
  conn = get_db()
  payments = conn.execute(
    """
    SELECT id, booking_id, amount, method, addon, created_at
    FROM payments
    ORDER BY id DESC
    """
  ).fetchall()
  conn.close()
  return jsonify([dict(row) for row in payments])


@app.post("/api/payments")
@login_required
@roles_required({"admin", "frontdesk", "manager"})
def create_payment(user):
  payload = request.get_json(silent=True) or {}
  booking_id = payload.get("bookingId")
  amount = payload.get("amount")
  method = (payload.get("method") or "").strip()
  addon = (payload.get("addon") or "None").strip()

  if booking_id is None or amount is None or not method:
    return jsonify({"error": "Booking ID, amount and method are required"}), 400
  if method not in {"Cash", "Card"}:
    return jsonify({"error": "Method must be Cash or Card"}), 400

  try:
    booking_id = int(booking_id)
    amount = float(amount)
  except (TypeError, ValueError):
    return jsonify({"error": "Invalid booking ID or amount"}), 400

  if amount <= 0:
    return jsonify({"error": "Amount must be greater than 0"}), 400

  conn = get_db()
  booking = conn.execute("SELECT id FROM bookings WHERE id = ?", (booking_id,)).fetchone()
  if not booking:
    conn.close()
    return jsonify({"error": "Booking not found"}), 404

  cursor = conn.execute(
    """
    INSERT INTO payments (booking_id, amount, method, addon, created_at)
    VALUES (?, ?, ?, ?, ?)
    """,
    (booking_id, amount, method, addon, datetime.utcnow().isoformat())
  )
  conn.commit()
  payment_id = cursor.lastrowid
  row = conn.execute(
    """
    SELECT id, booking_id, amount, method, addon, created_at
    FROM payments WHERE id = ?
    """,
    (payment_id,)
  ).fetchone()
  conn.close()
  return jsonify(dict(row)), 201


@app.get("/api/stats")
@login_required
def stats(user):
  conn = get_db()
  today = datetime.now(APP_TIMEZONE).date().isoformat()
  total_bookings = conn.execute("SELECT COUNT(*) AS c FROM bookings").fetchone()["c"]
  active_stays = conn.execute(
    "SELECT COUNT(*) AS c FROM bookings WHERE status = 'Checked-in'"
  ).fetchone()["c"]
  checked_out = conn.execute(
    "SELECT COUNT(*) AS c FROM bookings WHERE status = 'Checked-out'"
  ).fetchone()["c"]
  total_revenue = conn.execute(
    "SELECT COALESCE(SUM(amount), 0) AS total FROM payments"
  ).fetchone()["total"]
  arrivals_today = conn.execute(
    "SELECT COUNT(*) AS c FROM bookings WHERE check_in_date = ? AND status = 'Checked-in'",
    (today,)
  ).fetchone()["c"]
  departures_today = conn.execute(
    "SELECT COUNT(*) AS c FROM bookings WHERE status = 'Checked-out'",
  ).fetchone()["c"]
  stayovers_today = conn.execute(
    """
    SELECT COUNT(*) AS c FROM bookings
    WHERE status = 'Checked-in' AND check_in_date < ? AND check_out_date > ?
    """,
    (today, today)
  ).fetchone()["c"]
  conn.close()
  return jsonify(
    {
      "totalBookings": total_bookings,
      "activeStays": active_stays,
      "checkedOut": checked_out,
      "totalRevenue": total_revenue,
      "arrivalsToday": arrivals_today,
      "stayoversToday": stayovers_today,
      "departuresToday": departures_today
    }
  )


@app.get("/api/reports/monthly")
@login_required
@roles_required({"admin", "manager"})
def monthly_report(user):
  month = (request.args.get("month") or "").strip()
  if not month:
    month = datetime.now(APP_TIMEZONE).strftime("%Y-%m")
  try:
    month_start = datetime.strptime(f"{month}-01", "%Y-%m-%d")
  except ValueError:
    return jsonify({"error": "Month must be in YYYY-MM format"}), 400

  if month_start.month == 12:
    next_month = datetime(month_start.year + 1, 1, 1)
  else:
    next_month = datetime(month_start.year, month_start.month + 1, 1)

  month_start_iso = month_start.isoformat()
  next_month_iso = next_month.isoformat()
  month_start_date = month_start.strftime("%Y-%m-%d")
  next_month_date = next_month.strftime("%Y-%m-%d")

  conn = get_db()
  bookings_created = conn.execute(
    "SELECT COUNT(*) AS c FROM bookings WHERE created_at >= ? AND created_at < ?",
    (month_start_iso, next_month_iso)
  ).fetchone()["c"]
  checkins_in_month = conn.execute(
    "SELECT COUNT(*) AS c FROM bookings WHERE check_in_date >= ? AND check_in_date < ?",
    (month_start_date, next_month_date)
  ).fetchone()["c"]
  departures_in_month = conn.execute(
    "SELECT COUNT(*) AS c FROM bookings WHERE check_out_date >= ? AND check_out_date < ?",
    (month_start_date, next_month_date)
  ).fetchone()["c"]
  payments_count = conn.execute(
    "SELECT COUNT(*) AS c FROM payments WHERE created_at >= ? AND created_at < ?",
    (month_start_iso, next_month_iso)
  ).fetchone()["c"]
  revenue = conn.execute(
    "SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE created_at >= ? AND created_at < ?",
    (month_start_iso, next_month_iso)
  ).fetchone()["total"]
  conn.close()

  return jsonify(
    {
      "month": month,
      "bookingsCreated": bookings_created,
      "checkIns": checkins_in_month,
      "departures": departures_in_month,
      "paymentsCount": payments_count,
      "revenue": revenue
    }
  )


init_db()


if __name__ == "__main__":
  app.run(host="0.0.0.0", port=int(os.getenv("PORT", "8000")), debug=False)
