import os
import sqlite3
from datetime import UTC, datetime
from functools import wraps
from pathlib import Path
from zoneinfo import ZoneInfo

from flask import Flask, jsonify, request, send_from_directory, session
from werkzeug.security import check_password_hash, generate_password_hash

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = Path(os.getenv("HOTEL_DB_PATH", str(BASE_DIR / "hotel.db")))
APP_TIMEZONE = ZoneInfo(os.getenv("APP_TIMEZONE", "America/Chicago"))
DEFAULT_HOTEL_NAME = "Wingate Kansas City"
DEFAULT_HOTEL_CODE = "wingate-kansas-city"
ROOM_NUMBERS = (
  [str(number) for number in range(100, 132)] +
  [str(number) for number in range(150, 182)] +
  [str(number) for number in range(200, 232)] +
  [str(number) for number in range(250, 282)] +
  [str(number) for number in range(300, 332)] +
  [str(number) for number in range(350, 382)]
)
ROOM_STATUS_VALUES = {"Vacant Clean", "Vacant Dirty", "Occupied Clean", "Occupied Dirty", "Out of Order"}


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


def utc_now_iso():
  return datetime.now(UTC).isoformat()


def ensure_default_hotel(conn):
  hotel = conn.execute(
    "SELECT id, name, code FROM hotels WHERE code = ? LIMIT 1",
    (DEFAULT_HOTEL_CODE,)
  ).fetchone()
  if hotel:
    return hotel["id"]
  cursor = conn.execute(
    """
    INSERT INTO hotels (name, code, created_at)
    VALUES (?, ?, ?)
    """,
    (DEFAULT_HOTEL_NAME, DEFAULT_HOTEL_CODE, utc_now_iso())
  )
  return cursor.lastrowid


def create_default_user(conn, role, username, password, hotel_id=None):
  hashed_password = generate_password_hash(password)
  conn.execute(
    """
    INSERT INTO users (role, username, password_hash, hotel_id, created_at)
    VALUES (?, ?, ?, ?, ?)
    """,
    (role, username, hashed_password, hotel_id, utc_now_iso())
  )


def ensure_default_taxes(conn, hotel_id):
  defaults = [
    ("State Sales Tax", "1000", "Hotel", "percent", 8.73),
    ("City Tax", "1001", "Hotel", "percent", 7.50),
    ("Lodging Fee", "1004", "Hotel", "fixed", 3.00),
    ("City Lodging Fee", "1005", "Hotel", "fixed", 0.49)
  ]
  for name, code, level, tax_type, amount in defaults:
    conn.execute(
      """
      INSERT INTO hotel_taxes (hotel_id, name, code, level, tax_type, amount, active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?)
      ON CONFLICT(hotel_id, code)
      DO UPDATE SET
        name = excluded.name,
        level = excluded.level,
        tax_type = excluded.tax_type,
        amount = excluded.amount,
        active = 1
      """,
      (hotel_id, name, code, level, tax_type, amount, utc_now_iso())
    )


def seed_room_inventory(conn, hotel_id):
  for room_no in ROOM_NUMBERS:
    conn.execute(
      """
      INSERT INTO room_inventory (hotel_id, room_no, status, updated_at)
      VALUES (?, ?, 'Vacant Clean', ?)
      ON CONFLICT(hotel_id, room_no) DO NOTHING
      """,
      (hotel_id, room_no, utc_now_iso())
    )


def set_room_status(conn, hotel_id, room_no, status):
  if status not in ROOM_STATUS_VALUES:
    raise ValueError(f"Invalid room status: {status}")
  conn.execute(
    """
    INSERT INTO room_inventory (hotel_id, room_no, status, updated_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(hotel_id, room_no)
    DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at
    """,
    (hotel_id, room_no, status, utc_now_iso())
  )


def room_status_counts(conn, hotel_id):
  rows = conn.execute(
    """
    SELECT status, COUNT(*) AS count
    FROM room_inventory
    WHERE hotel_id = ?
    GROUP BY status
    """,
    (hotel_id,)
  ).fetchall()
  counts = {row["status"]: int(row["count"]) for row in rows}
  vacant_clean = counts.get("Vacant Clean", 0)
  vacant_dirty = counts.get("Vacant Dirty", 0)
  occupied_clean = counts.get("Occupied Clean", 0)
  occupied_dirty = counts.get("Occupied Dirty", 0)
  return {
    "availableRooms": vacant_clean,
    "vacantClean": vacant_clean,
    "vacantDirty": vacant_dirty,
    "occupiedClean": occupied_clean,
    "occupiedDirty": occupied_dirty,
    "outOfOrder": counts.get("Out of Order", 0)
  }


def init_db():
  schema = (BASE_DIR / "schema.sql").read_text(encoding="utf-8")
  conn = get_db()
  conn.executescript(schema)
  migrate_db(conn)
  default_hotel_id = ensure_default_hotel(conn)
  ensure_default_taxes(conn, default_hotel_id)
  seed_room_inventory(conn, default_hotel_id)

  defaults = [
    ("admin", "admin", "admin", default_hotel_id),
    ("frontdesk", "frontdesk", "frontdesk", default_hotel_id),
    ("manager", "manager", "manager", default_hotel_id)
  ]

  for role, username, password, hotel_id in defaults:
    exists = conn.execute("SELECT id FROM users WHERE role = ? LIMIT 1", (role,)).fetchone()
    if not exists:
      create_default_user(conn, role, username, password, hotel_id)

  conn.commit()
  conn.close()


def migrate_db(conn):
  conn.execute(
    """
    CREATE TABLE IF NOT EXISTS hotels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      code TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL
    )
    """
  )
  hotel_id = ensure_default_hotel(conn)
  ensure_default_taxes(conn, hotel_id)
  user_columns = {
    row["name"] for row in conn.execute("PRAGMA table_info(users)").fetchall()
  }
  if "hotel_id" not in user_columns:
    conn.execute("ALTER TABLE users ADD COLUMN hotel_id INTEGER")
  conn.execute("UPDATE users SET hotel_id = ? WHERE hotel_id IS NULL", (hotel_id,))
  columns = {
    row["name"] for row in conn.execute("PRAGMA table_info(bookings)").fetchall()
  }
  if "hotel_id" not in columns:
    conn.execute("ALTER TABLE bookings ADD COLUMN hotel_id INTEGER NOT NULL DEFAULT 1")
  conn.execute("UPDATE bookings SET hotel_id = ? WHERE hotel_id IS NULL OR hotel_id = 0", (hotel_id,))
  if "occupant_count" not in columns:
    conn.execute("ALTER TABLE bookings ADD COLUMN occupant_count INTEGER NOT NULL DEFAULT 1")
  if "nightly_rate" not in columns:
    conn.execute("ALTER TABLE bookings ADD COLUMN nightly_rate REAL NOT NULL DEFAULT 0")
  if "guest_address" not in columns:
    conn.execute("ALTER TABLE bookings ADD COLUMN guest_address TEXT")
  if "document_id_type" not in columns:
    conn.execute("ALTER TABLE bookings ADD COLUMN document_id_type TEXT")
  if "document_id_number" not in columns:
    conn.execute("ALTER TABLE bookings ADD COLUMN document_id_number TEXT")
  if "market_source" not in columns:
    conn.execute("ALTER TABLE bookings ADD COLUMN market_source TEXT")
  if "checked_in_at" not in columns:
    conn.execute("ALTER TABLE bookings ADD COLUMN checked_in_at TEXT")
  if "checked_out_at" not in columns:
    conn.execute("ALTER TABLE bookings ADD COLUMN checked_out_at TEXT")
  bookings_sql = conn.execute(
    "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'bookings'"
  ).fetchone()
  if bookings_sql and "'Canceled'" not in (bookings_sql["sql"] or ""):
    conn.execute("ALTER TABLE bookings RENAME TO bookings_old")
    conn.execute(
      """
      CREATE TABLE bookings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        hotel_id INTEGER NOT NULL,
        guest_name TEXT NOT NULL,
        guest_phone TEXT NOT NULL,
        guest_address TEXT,
        document_id_type TEXT,
        document_id_number TEXT,
        market_source TEXT,
        room_type TEXT NOT NULL,
        room_no TEXT NOT NULL,
        occupant_count INTEGER NOT NULL DEFAULT 1,
        nightly_rate REAL NOT NULL DEFAULT 0,
        check_in_date TEXT NOT NULL,
        check_out_date TEXT NOT NULL,
        checked_in_at TEXT,
        checked_out_at TEXT,
        status TEXT NOT NULL CHECK(status IN ('Reserved', 'Checked-in', 'Checked-out', 'Canceled')),
        created_at TEXT NOT NULL,
        FOREIGN KEY (hotel_id) REFERENCES hotels(id)
      )
      """
    )
    conn.execute(
      """
      INSERT INTO bookings (
        id, hotel_id, guest_name, guest_phone, guest_address, document_id_type, document_id_number,
        market_source, room_type, room_no, occupant_count, nightly_rate,
        check_in_date, check_out_date, checked_in_at, checked_out_at, status, created_at
      )
      SELECT
        id, hotel_id, guest_name, guest_phone, guest_address, document_id_type, document_id_number,
        market_source, room_type, room_no, occupant_count, nightly_rate,
        check_in_date, check_out_date, checked_in_at, checked_out_at, status, created_at
      FROM bookings_old
      """
    )
    conn.execute("DROP TABLE bookings_old")
  conn.execute(
    """
    CREATE TABLE IF NOT EXISTS room_rates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hotel_id INTEGER NOT NULL DEFAULT 1,
      rate_date TEXT NOT NULL,
      room_type TEXT NOT NULL,
      nightly_rate REAL NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(hotel_id, rate_date, room_type)
    )
    """
  )
  rate_columns = {
    row["name"] for row in conn.execute("PRAGMA table_info(room_rates)").fetchall()
  }
  if "hotel_id" not in rate_columns:
    conn.execute("ALTER TABLE room_rates ADD COLUMN hotel_id INTEGER NOT NULL DEFAULT 1")
  conn.execute("UPDATE room_rates SET hotel_id = ? WHERE hotel_id IS NULL OR hotel_id = 0", (hotel_id,))
  conn.execute(
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_room_rates_hotel_date_type ON room_rates (hotel_id, rate_date, room_type)"
  )
  conn.execute(
    """
    CREATE TABLE IF NOT EXISTS default_room_rates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hotel_id INTEGER NOT NULL DEFAULT 1,
      room_type TEXT NOT NULL,
      nightly_rate REAL NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(hotel_id, room_type)
    )
    """
  )
  default_rates_sql = conn.execute(
    "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'default_room_rates'"
  ).fetchone()
  if default_rates_sql and "room_type TEXT NOT NULL UNIQUE" in (default_rates_sql["sql"] or ""):
    conn.execute("ALTER TABLE default_room_rates RENAME TO default_room_rates_old")
    conn.execute(
      """
      CREATE TABLE default_room_rates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        hotel_id INTEGER NOT NULL DEFAULT 1,
        room_type TEXT NOT NULL,
        nightly_rate REAL NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(hotel_id, room_type)
      )
      """
    )
    conn.execute(
      """
      INSERT OR REPLACE INTO default_room_rates (id, hotel_id, room_type, nightly_rate, updated_at)
      SELECT id, COALESCE(hotel_id, ?), room_type, nightly_rate, updated_at
      FROM default_room_rates_old
      """,
      (hotel_id,)
    )
    conn.execute("DROP TABLE default_room_rates_old")
  default_rate_columns = {
    row["name"] for row in conn.execute("PRAGMA table_info(default_room_rates)").fetchall()
  }
  if "hotel_id" not in default_rate_columns:
    conn.execute("ALTER TABLE default_room_rates ADD COLUMN hotel_id INTEGER NOT NULL DEFAULT 1")
  conn.execute("UPDATE default_room_rates SET hotel_id = ? WHERE hotel_id IS NULL OR hotel_id = 0", (hotel_id,))
  conn.execute(
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_default_room_rates_hotel_type ON default_room_rates (hotel_id, room_type)"
  )
  conn.execute(
    """
    CREATE TABLE IF NOT EXISTS hotel_taxes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hotel_id INTEGER NOT NULL DEFAULT 1,
      name TEXT NOT NULL,
      code TEXT NOT NULL,
      level TEXT NOT NULL,
      tax_type TEXT NOT NULL CHECK(tax_type IN ('percent', 'fixed')),
      amount REAL NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      UNIQUE(hotel_id, code)
    )
    """
  )
  conn.execute(
    """
    CREATE TABLE IF NOT EXISTS booking_tax_selections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL,
      tax_id INTEGER NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL,
      UNIQUE(booking_id, tax_id)
    )
    """
  )
  conn.execute(
    """
    CREATE TABLE IF NOT EXISTS booking_charges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      created_at TEXT NOT NULL
    )
    """
  )
  ensure_default_taxes(conn, hotel_id)
  conn.execute(
    """
    CREATE TABLE IF NOT EXISTS room_inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hotel_id INTEGER NOT NULL,
      room_no TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('Vacant Clean', 'Vacant Dirty', 'Occupied Clean', 'Occupied Dirty', 'Out of Order')),
      updated_at TEXT NOT NULL,
      UNIQUE(hotel_id, room_no)
    )
    """
  )
  conn.execute(
    """
    CREATE TABLE IF NOT EXISTS bank_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hotel_id INTEGER NOT NULL,
      bank_date TEXT NOT NULL,
      opening_amount REAL NOT NULL DEFAULT 0,
      opened_at TEXT NOT NULL,
      closed_at TEXT,
      closing_cash REAL,
      closing_card REAL,
      closing_total REAL,
      UNIQUE(hotel_id, bank_date)
    )
    """
  )
  seed_room_inventory(conn, hotel_id)


def current_user():
  user_id = session.get("user_id")
  if not user_id:
    return None
  conn = get_db()
  default_hotel_id = ensure_default_hotel(conn)
  user = conn.execute(
    "SELECT id, role, username, hotel_id FROM users WHERE id = ?",
    (user_id,)
  ).fetchone()
  if not user:
    conn.close()
    return None
  active_hotel_id = session.get("hotel_context_id") if user["role"] == "admin" else user["hotel_id"]
  active_hotel_id = active_hotel_id or default_hotel_id
  hotel = conn.execute(
    "SELECT id, name, code FROM hotels WHERE id = ?",
    (active_hotel_id,)
  ).fetchone()
  conn.close()
  payload = dict(user)
  payload["active_hotel_id"] = active_hotel_id
  payload["active_hotel_name"] = hotel["name"] if hotel else DEFAULT_HOTEL_NAME
  payload["active_hotel_code"] = hotel["code"] if hotel else DEFAULT_HOTEL_CODE
  return payload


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


def today_iso():
  return datetime.now(APP_TIMEZONE).date().isoformat()


def nights_between(check_in_date, check_out_date):
  start = datetime.strptime(check_in_date, "%Y-%m-%d").date()
  end = datetime.strptime(check_out_date, "%Y-%m-%d").date()
  return max((end - start).days, 1)


def booking_payment_total(conn, booking_id):
  return float(
    conn.execute(
      "SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE booking_id = ?",
      (booking_id,)
    ).fetchone()["total"]
  )


def booking_charge_rows(conn, booking_id):
  rows = conn.execute(
    """
    SELECT id, booking_id, description, amount, created_at
    FROM booking_charges
    WHERE booking_id = ?
    ORDER BY created_at DESC, id DESC
    """,
    (booking_id,)
  ).fetchall()
  return [
    {
      "id": row["id"],
      "booking_id": row["booking_id"],
      "description": row["description"],
      "amount": float(row["amount"] or 0),
      "created_at": row["created_at"]
    }
    for row in rows
  ]


def booking_taxes(conn, booking_id, hotel_id, room_total):
  rows = conn.execute(
    """
    SELECT
      t.id,
      t.name,
      t.code,
      t.level,
      t.tax_type,
      t.amount,
      COALESCE(s.enabled, 1) AS enabled
    FROM hotel_taxes t
    LEFT JOIN booking_tax_selections s
      ON s.tax_id = t.id AND s.booking_id = ?
    WHERE t.hotel_id = ? AND t.active = 1
    ORDER BY t.id
    """,
    (booking_id, hotel_id)
  ).fetchall()
  taxes = []
  for row in rows:
    amount = float(row["amount"] or 0)
    applied_amount = round(room_total * amount / 100, 2) if row["tax_type"] == "percent" else round(amount, 2)
    taxes.append({
      "id": row["id"],
      "name": row["name"],
      "code": row["code"],
      "level": row["level"],
      "tax_type": row["tax_type"],
      "rate": amount,
      "enabled": bool(row["enabled"]),
      "applied_amount": applied_amount if bool(row["enabled"]) else 0.0
    })
  return taxes


def build_booking_payload(conn, row):
  booking = dict(row)
  booking["occupant_count"] = int(booking.get("occupant_count") or 0)
  booking["nightly_rate"] = float(booking.get("nightly_rate") or 0)
  booking["night_count"] = nights_between(booking["check_in_date"], booking["check_out_date"])
  booking["room_total"] = round(booking["nightly_rate"] * booking["night_count"], 2)
  booking["charges"] = booking_charge_rows(conn, booking["id"])
  booking["charge_total"] = round(sum(charge["amount"] for charge in booking["charges"]), 2)
  booking["taxes"] = booking_taxes(conn, booking["id"], booking["hotel_id"], booking["room_total"])
  booking["tax_total"] = round(sum(tax["applied_amount"] for tax in booking["taxes"]), 2)
  booking["reservation_total"] = round(booking["room_total"] + booking["tax_total"] + booking["charge_total"], 2)
  booking["paid_total"] = round(booking_payment_total(conn, booking["id"]), 2)
  booking["estimated_balance"] = round(booking["reservation_total"] - booking["paid_total"], 2)
  return booking


def iso_date_from_timestamp(timestamp_value):
  if not timestamp_value:
    return ""
  return str(timestamp_value)[:10]


def allowed_room_types():
  return {"King Size", "Two Beds", "Handicapped 1", "Handicapped 2"}


def active_hotel_id_for_user(user):
  return user["active_hotel_id"]


def booking_where_clause(user):
  return "WHERE hotel_id = ?", [active_hotel_id_for_user(user)]


def hotel_guard_clause(user, alias=""):
  prefix = f"{alias}." if alias else ""
  return f" AND {prefix}hotel_id = ?", [active_hotel_id_for_user(user)]


def month_bounds(month_value):
  if not month_value:
    month_value = datetime.now(APP_TIMEZONE).strftime("%Y-%m")
  month_start = datetime.strptime(f"{month_value}-01", "%Y-%m-%d")
  if month_start.month == 12:
    next_month = datetime(month_start.year + 1, 1, 1)
  else:
    next_month = datetime(month_start.year, month_start.month + 1, 1)
  return month_value, month_start, next_month


def bank_summary_for_date(conn, hotel_id, bank_date):
  session_row = conn.execute(
    """
    SELECT id, hotel_id, bank_date, opening_amount, opened_at, closed_at,
           closing_cash, closing_card, closing_total
    FROM bank_sessions
    WHERE hotel_id = ? AND bank_date = ?
    """,
    (hotel_id, bank_date)
  ).fetchone()
  payment_rows = conn.execute(
    """
    SELECT p.method, COALESCE(SUM(p.amount), 0) AS total
    FROM payments p
    JOIN bookings b ON b.id = p.booking_id
    WHERE b.hotel_id = ?
      AND substr(p.created_at, 1, 10) = ?
    GROUP BY p.method
    """,
    (hotel_id, bank_date)
  ).fetchall()
  totals = {"Cash": 0.0, "Card": 0.0}
  for row in payment_rows:
    totals[row["method"]] = float(row["total"] or 0)
  total_amount = round(totals["Cash"] + totals["Card"], 2)
  return {
    "opened": bool(session_row),
    "closed": bool(session_row and session_row["closed_at"]),
    "bankDate": bank_date,
    "openingAmount": float(session_row["opening_amount"] or 0) if session_row else 0.0,
    "openedAt": session_row["opened_at"] if session_row else None,
    "closedAt": session_row["closed_at"] if session_row else None,
    "cashTotal": round(totals["Cash"], 2),
    "cardTotal": round(totals["Card"], 2),
    "total": total_amount,
    "closingCash": float(session_row["closing_cash"] or 0) if session_row and session_row["closing_cash"] is not None else round(totals["Cash"], 2),
    "closingCard": float(session_row["closing_card"] or 0) if session_row and session_row["closing_card"] is not None else round(totals["Card"], 2),
    "closingTotal": float(session_row["closing_total"] or 0) if session_row and session_row["closing_total"] is not None else total_amount
  }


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
  default_hotel_id = ensure_default_hotel(conn)
  user = conn.execute(
    "SELECT id, role, username, password_hash, hotel_id FROM users WHERE role = ? AND username = ? LIMIT 1",
    (role, username)
  ).fetchone()

  if not user or not check_password_hash(user["password_hash"], password):
    conn.close()
    return jsonify({"error": "Invalid credentials"}), 401

  session.clear()
  session["user_id"] = user["id"]
  session["hotel_context_id"] = user["hotel_id"] or default_hotel_id
  hotel = conn.execute(
    "SELECT id, name, code FROM hotels WHERE id = ?",
    (session["hotel_context_id"],)
  ).fetchone()
  conn.close()
  return jsonify({
    "id": user["id"],
    "role": user["role"],
    "username": user["username"],
    "hotelId": session["hotel_context_id"],
    "hotelName": hotel["name"] if hotel else DEFAULT_HOTEL_NAME,
    "hotelCode": hotel["code"] if hotel else DEFAULT_HOTEL_CODE
  })


@app.post("/api/logout")
def logout():
  session.clear()
  return jsonify({"ok": True})


@app.get("/api/me")
@login_required
def me(user):
  return jsonify({
    "id": user["id"],
    "role": user["role"],
    "username": user["username"],
    "hotelId": user["active_hotel_id"],
    "hotelName": user["active_hotel_name"],
    "hotelCode": user["active_hotel_code"]
  })


@app.get("/api/hotels")
@login_required
@roles_required({"admin"})
def list_hotels(user):
  conn = get_db()
  hotels = conn.execute(
    "SELECT id, name, code, created_at FROM hotels ORDER BY name"
  ).fetchall()
  conn.close()
  return jsonify([dict(row) for row in hotels])


@app.post("/api/hotels")
@login_required
@roles_required({"admin"})
def create_hotel(user):
  payload = request.get_json(silent=True) or {}
  name = (payload.get("name") or "").strip()
  code = (payload.get("code") or "").strip().lower()
  if len(name) < 3:
    return jsonify({"error": "Hotel name must be at least 3 characters"}), 400
  if len(code) < 3:
    return jsonify({"error": "Hotel code must be at least 3 characters"}), 400

  conn = get_db()
  existing = conn.execute(
    "SELECT id FROM hotels WHERE name = ? OR code = ? LIMIT 1",
    (name, code)
  ).fetchone()
  if existing:
    conn.close()
    return jsonify({"error": "Hotel already exists"}), 409
  cursor = conn.execute(
    """
    INSERT INTO hotels (name, code, created_at)
    VALUES (?, ?, ?)
    """,
    (name, code, utc_now_iso())
  )
  ensure_default_taxes(conn, cursor.lastrowid)
  seed_room_inventory(conn, cursor.lastrowid)
  conn.commit()
  hotel = conn.execute(
    "SELECT id, name, code, created_at FROM hotels WHERE id = ?",
    (cursor.lastrowid,)
  ).fetchone()
  conn.close()
  return jsonify(dict(hotel)), 201


@app.post("/api/admin/hotel-context")
@login_required
@roles_required({"admin"})
def set_hotel_context(user):
  payload = request.get_json(silent=True) or {}
  hotel_id = payload.get("hotelId")
  try:
    hotel_id = int(hotel_id)
  except (TypeError, ValueError):
    return jsonify({"error": "Valid hotel is required"}), 400
  conn = get_db()
  hotel = conn.execute(
    "SELECT id, name, code FROM hotels WHERE id = ?",
    (hotel_id,)
  ).fetchone()
  conn.close()
  if not hotel:
    return jsonify({"error": "Hotel not found"}), 404
  session["hotel_context_id"] = hotel_id
  return jsonify({"hotelId": hotel["id"], "hotelName": hotel["name"], "hotelCode": hotel["code"]})


@app.post("/api/users")
@login_required
@roles_required({"admin"})
def create_user(user):
  payload = request.get_json(silent=True) or {}
  role = (payload.get("role") or "").strip()
  username = (payload.get("username") or "").strip()
  password = payload.get("password") or ""
  hotel_id = payload.get("hotelId")

  if role not in {"frontdesk", "manager"}:
    return jsonify({"error": "Role must be frontdesk or manager"}), 400
  if len(username) < 3:
    return jsonify({"error": "Username must be at least 3 characters"}), 400
  if len(password) < 8:
    return jsonify({"error": "Password must be at least 8 characters"}), 400

  conn = get_db()
  try:
    hotel_id = int(hotel_id)
  except (TypeError, ValueError):
    conn.close()
    return jsonify({"error": "Hotel is required for staff account"}), 400
  hotel = conn.execute(
    "SELECT id, name FROM hotels WHERE id = ?",
    (hotel_id,)
  ).fetchone()
  if not hotel:
    conn.close()
    return jsonify({"error": "Selected hotel was not found"}), 404
  existing = conn.execute(
    "SELECT id FROM users WHERE username = ? LIMIT 1",
    (username,)
  ).fetchone()
  if existing:
    conn.close()
    return jsonify({"error": "Username already exists"}), 409

  cursor = conn.execute(
    """
    INSERT INTO users (role, username, password_hash, hotel_id, created_at)
    VALUES (?, ?, ?, ?, ?)
    """,
    (role, username, generate_password_hash(password), hotel_id, utc_now_iso())
  )
  conn.commit()
  user_id = cursor.lastrowid
  row = conn.execute(
    "SELECT id, role, username, hotel_id, created_at FROM users WHERE id = ?",
    (user_id,)
  ).fetchone()
  conn.close()
  return jsonify(dict(row)), 201


@app.post("/api/admin/change-password")
@login_required
@roles_required({"admin"})
def change_admin_password(user):
  payload = request.get_json(silent=True) or {}
  current_password = payload.get("currentPassword") or ""
  new_password = payload.get("newPassword") or ""

  if not current_password or not new_password:
    return jsonify({"error": "Current password and new password are required"}), 400
  if len(new_password) < 8:
    return jsonify({"error": "New password must be at least 8 characters"}), 400

  conn = get_db()
  admin_user = conn.execute(
    "SELECT id, password_hash FROM users WHERE id = ? AND role = 'admin' LIMIT 1",
    (user["id"],)
  ).fetchone()
  if not admin_user:
    conn.close()
    return jsonify({"error": "Admin account not found"}), 404
  if not check_password_hash(admin_user["password_hash"], current_password):
    conn.close()
    return jsonify({"error": "Current password is incorrect"}), 401

  conn.execute(
    "UPDATE users SET password_hash = ? WHERE id = ?",
    (generate_password_hash(new_password), user["id"])
  )
  conn.commit()
  conn.close()
  return jsonify({"ok": True})


@app.get("/api/bookings")
@login_required
def list_bookings(user):
  conn = get_db()
  where_clause, params = booking_where_clause(user)
  bookings = conn.execute(
    f"""
    SELECT id, hotel_id, guest_name, guest_phone, guest_address, document_id_type, document_id_number,
           market_source,
           room_type, room_no, occupant_count, nightly_rate,
           check_in_date, check_out_date, checked_in_at, checked_out_at, status, created_at
    FROM bookings
    {where_clause} AND status != 'Canceled'
    ORDER BY id DESC
    """,
    params
  ).fetchall()
  payload = [build_booking_payload(conn, row) for row in bookings]
  conn.close()
  return jsonify(payload)


@app.get("/api/bookings/cancellations")
@login_required
def list_cancellations(user):
  conn = get_db()
  where_clause, params = booking_where_clause(user)
  bookings = conn.execute(
    f"""
    SELECT id, hotel_id, guest_name, guest_phone, guest_address, document_id_type, document_id_number,
           market_source,
           room_type, room_no, occupant_count, nightly_rate,
           check_in_date, check_out_date, checked_in_at, checked_out_at, status, created_at
    FROM bookings
    {where_clause} AND status = 'Canceled'
    ORDER BY id DESC
    """,
    params
  ).fetchall()
  payload = [build_booking_payload(conn, row) for row in bookings]
  conn.close()
  return jsonify(payload)


@app.get("/api/rooms")
@login_required
def list_rooms(user):
  conn = get_db()
  hotel_id = active_hotel_id_for_user(user)
  seed_room_inventory(conn, hotel_id)
  rooms = conn.execute(
    """
    SELECT room_no, status, updated_at
    FROM room_inventory
    WHERE hotel_id = ?
    ORDER BY CAST(room_no AS INTEGER)
    """,
    (hotel_id,)
  ).fetchall()
  conn.commit()
  conn.close()
  return jsonify([dict(row) for row in rooms])


@app.post("/api/rooms/<room_no>/status")
@login_required
@roles_required({"admin", "frontdesk", "manager"})
def update_room_status(user, room_no):
  payload = request.get_json(silent=True) or {}
  status = (payload.get("status") or "").strip()
  if room_no not in ROOM_NUMBERS:
    return jsonify({"error": "Unknown room number"}), 404
  if status not in ROOM_STATUS_VALUES:
    return jsonify({"error": "Invalid room status"}), 400

  conn = get_db()
  hotel_id = active_hotel_id_for_user(user)
  set_room_status(conn, hotel_id, room_no, status)
  conn.commit()
  room = conn.execute(
    "SELECT room_no, status, updated_at FROM room_inventory WHERE hotel_id = ? AND room_no = ?",
    (hotel_id, room_no)
  ).fetchone()
  conn.close()
  return jsonify(dict(room))


@app.post("/api/bookings")
@login_required
@roles_required({"admin", "frontdesk", "manager"})
def create_booking(user):
  payload = request.get_json(silent=True) or {}
  guest_name = (payload.get("guestName") or "").strip()
  guest_phone = (payload.get("guestPhone") or "").strip()
  guest_address = (payload.get("guestAddress") or "").strip()
  document_id_type = (payload.get("documentIdType") or "").strip()
  document_id_number = (payload.get("documentIdNumber") or "").strip()
  market_source = (payload.get("marketSource") or "").strip()
  room_type = (payload.get("roomType") or "").strip()
  room_no = (payload.get("roomNo") or "").strip()
  occupant_count = payload.get("occupantCount")
  nightly_rate = payload.get("nightlyRate")
  check_in_date = (payload.get("checkInDate") or "").strip()
  check_out_date = (payload.get("checkOutDate") or "").strip()

  if not all([guest_name, room_type, room_no, check_in_date, check_out_date]):
    return jsonify({"error": "All booking fields are required"}), 400
  if room_no not in ROOM_NUMBERS:
    return jsonify({"error": "Please select a valid room number"}), 400
  if not parse_iso_date(check_in_date) or not parse_iso_date(check_out_date):
    return jsonify({"error": "Date format must be YYYY-MM-DD"}), 400
  if check_out_date < check_in_date:
    return jsonify({"error": "Check-out date cannot be before check-in date"}), 400
  try:
    occupant_count = int(occupant_count)
    nightly_rate = float(nightly_rate)
  except (TypeError, ValueError):
    return jsonify({"error": "Occupants and nightly rate must be valid numbers"}), 400
  if occupant_count < 1:
    return jsonify({"error": "Occupants must be at least 1"}), 400
  if nightly_rate < 0:
    return jsonify({"error": "Nightly rate cannot be negative"}), 400

  conn = get_db()
  hotel_id = active_hotel_id_for_user(user)
  room_conflict = conn.execute(
    """
    SELECT id FROM bookings
    WHERE hotel_id = ?
      AND room_no = ?
      AND status NOT IN ('Checked-out', 'Canceled')
      AND NOT (check_out_date <= ? OR check_in_date >= ?)
    LIMIT 1
    """,
    (hotel_id, room_no, check_in_date, check_out_date)
  ).fetchone()
  if room_conflict:
    conn.close()
    return jsonify({"error": f"Room {room_no} is already assigned to an active stay"}), 409

  cursor = conn.execute(
    """
    INSERT INTO bookings (
      hotel_id, guest_name, guest_phone, guest_address, document_id_type, document_id_number, market_source,
      room_type, room_no, occupant_count, nightly_rate,
      check_in_date, check_out_date, checked_in_at, checked_out_at, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, 'Reserved', ?)
    """,
    (
      hotel_id,
      guest_name,
      guest_phone,
      guest_address or None,
      document_id_type or None,
      document_id_number or None,
      market_source or None,
      room_type,
      room_no,
      occupant_count,
      nightly_rate,
      check_in_date,
      check_out_date,
      utc_now_iso()
    )
  )
  conn.commit()
  booking_id = cursor.lastrowid
  row = conn.execute(
    """
    SELECT id, hotel_id, guest_name, guest_phone, guest_address, document_id_type, document_id_number,
           market_source,
           room_type, room_no, occupant_count, nightly_rate,
           check_in_date, check_out_date, checked_in_at, checked_out_at, status, created_at
    FROM bookings WHERE id = ?
    """,
    (booking_id,)
  ).fetchone()
  payload = build_booking_payload(conn, row)
  conn.close()
  return jsonify(payload), 201


@app.post("/api/bookings/<int:booking_id>/checkin")
@login_required
@roles_required({"admin", "frontdesk", "manager"})
def checkin_booking(user, booking_id):
  conn = get_db()
  booking = conn.execute(
    """
    SELECT id, hotel_id, room_no, status, check_in_date, check_out_date
           , checked_in_at, checked_out_at
    FROM bookings WHERE id = ?
    """,
    (booking_id,)
  ).fetchone()
  if not booking:
    conn.close()
    return jsonify({"error": "Booking not found"}), 404
  if booking["status"] == "Checked-out":
    conn.close()
    return jsonify({"error": "Booking already checked-out"}), 409
  if booking["status"] == "Canceled":
    conn.close()
    return jsonify({"error": "Canceled reservations cannot be checked in"}), 409
  if user["role"] != "admin" and booking["hotel_id"] != active_hotel_id_for_user(user):
    conn.close()
    return jsonify({"error": "Booking not found"}), 404
  if booking["status"] == "Checked-in":
    conn.close()
    return jsonify({"error": "Booking already checked-in"}), 409
  if booking["check_in_date"] != today_iso():
    conn.close()
    return jsonify({"error": "Guests can only be checked in on the actual check-in date"}), 409

  conn.execute(
    "UPDATE bookings SET status = 'Checked-in', checked_in_at = ?, checked_out_at = NULL WHERE id = ?",
    (datetime.now(APP_TIMEZONE).isoformat(), booking_id)
  )
  set_room_status(conn, booking["hotel_id"], booking["room_no"], "Occupied Clean")
  conn.commit()
  conn.close()
  return jsonify({"ok": True})


@app.post("/api/bookings/<int:booking_id>/checkout")
@login_required
@roles_required({"admin", "frontdesk", "manager"})
def checkout_booking(user, booking_id):
  conn = get_db()
  booking = conn.execute(
    """
    SELECT id, hotel_id, room_no, status, checked_in_at, checked_out_at, nightly_rate, check_in_date, check_out_date
    FROM bookings WHERE id = ?
    """,
    (booking_id,)
  ).fetchone()
  if not booking:
    conn.close()
    return jsonify({"error": "Booking not found"}), 404
  if user["role"] != "admin" and booking["hotel_id"] != active_hotel_id_for_user(user):
    conn.close()
    return jsonify({"error": "Booking not found"}), 404
  if booking["status"] == "Checked-out":
    conn.close()
    return jsonify({"error": "Booking already checked-out"}), 409
  if booking["status"] == "Canceled":
    conn.close()
    return jsonify({"error": "Canceled reservations cannot be checked out"}), 409
  if booking["status"] != "Checked-in":
    conn.close()
    return jsonify({"error": "Only checked-in reservations can be checked out"}), 409
  booking_payload = build_booking_payload(conn, booking)
  remaining_balance = round(float(booking_payload["estimated_balance"] or 0), 2)
  if remaining_balance > 0:
    conn.close()
    return jsonify({"error": f"Collect the remaining balance first: ${remaining_balance:.2f}"}), 409

  conn.execute(
    "UPDATE bookings SET status = 'Checked-out', checked_out_at = ? WHERE id = ?",
    (datetime.now(APP_TIMEZONE).isoformat(), booking_id)
  )
  set_room_status(conn, booking["hotel_id"], booking["room_no"], "Vacant Dirty")
  conn.commit()
  conn.close()
  return jsonify({"ok": True})


@app.post("/api/bookings/<int:booking_id>/undo-checkin")
@login_required
@roles_required({"admin", "frontdesk", "manager"})
def undo_checkin_booking(user, booking_id):
  conn = get_db()
  booking = conn.execute(
    """
    SELECT id, hotel_id, room_no, status, checked_in_at, checked_out_at
    FROM bookings WHERE id = ?
    """,
    (booking_id,)
  ).fetchone()
  if not booking:
    conn.close()
    return jsonify({"error": "Booking not found"}), 404
  if user["role"] != "admin" and booking["hotel_id"] != active_hotel_id_for_user(user):
    conn.close()
    return jsonify({"error": "Booking not found"}), 404
  if booking["status"] != "Checked-in":
    conn.close()
    return jsonify({"error": "Only checked-in reservations can undo check-in"}), 409

  conn.execute(
    "UPDATE bookings SET status = 'Reserved', checked_in_at = NULL, checked_out_at = NULL WHERE id = ?",
    (booking_id,)
  )
  set_room_status(conn, booking["hotel_id"], booking["room_no"], "Vacant Clean")
  conn.commit()
  conn.close()
  return jsonify({"ok": True})


@app.post("/api/bookings/<int:booking_id>/undo-checkout")
@login_required
@roles_required({"admin", "frontdesk", "manager"})
def undo_checkout_booking(user, booking_id):
  conn = get_db()
  booking = conn.execute(
    """
    SELECT id, hotel_id, room_no, status, checked_in_at, checked_out_at
    FROM bookings WHERE id = ?
    """,
    (booking_id,)
  ).fetchone()
  if not booking:
    conn.close()
    return jsonify({"error": "Booking not found"}), 404
  if user["role"] != "admin" and booking["hotel_id"] != active_hotel_id_for_user(user):
    conn.close()
    return jsonify({"error": "Booking not found"}), 404
  if booking["status"] != "Checked-out":
    conn.close()
    return jsonify({"error": "Only checked-out reservations can undo check-out"}), 409

  restored_checkin = booking["checked_in_at"] or datetime.now(APP_TIMEZONE).isoformat()
  conn.execute(
    "UPDATE bookings SET status = 'Checked-in', checked_in_at = ?, checked_out_at = NULL WHERE id = ?",
    (restored_checkin, booking_id)
  )
  set_room_status(conn, booking["hotel_id"], booking["room_no"], "Occupied Clean")
  conn.commit()
  conn.close()
  return jsonify({"ok": True})


@app.post("/api/bookings/<int:booking_id>/update")
@login_required
@roles_required({"admin", "frontdesk", "manager"})
def update_booking(user, booking_id):
  payload = request.get_json(silent=True) or {}
  conn = get_db()
  booking = conn.execute(
    """
    SELECT id, hotel_id, guest_name, guest_phone, guest_address, document_id_type, document_id_number, market_source,
           room_type, room_no, occupant_count, nightly_rate,
           check_in_date, check_out_date, checked_in_at, checked_out_at, status, created_at
    FROM bookings
    WHERE id = ?
    """,
    (booking_id,)
  ).fetchone()
  if not booking:
    conn.close()
    return jsonify({"error": "Booking not found"}), 404
  if user["role"] != "admin" and booking["hotel_id"] != active_hotel_id_for_user(user):
    conn.close()
    return jsonify({"error": "Booking not found"}), 404
  if booking["status"] == "Checked-out":
    conn.close()
    return jsonify({"error": "Checked-out reservations cannot be edited"}), 409
  if booking["status"] == "Canceled":
    conn.close()
    return jsonify({"error": "Canceled reservations cannot be edited"}), 409

  new_check_in_date = (payload.get("checkInDate") or booking["check_in_date"]).strip()
  new_check_out_date = (payload.get("checkOutDate") or booking["check_out_date"]).strip()
  new_room_type = (payload.get("roomType") or booking["room_type"]).strip()
  new_room_no = (payload.get("roomNo") or booking["room_no"]).strip()

  if not parse_iso_date(new_check_in_date) or not parse_iso_date(new_check_out_date):
    conn.close()
    return jsonify({"error": "Date format must be YYYY-MM-DD"}), 400
  if new_check_out_date < new_check_in_date:
    conn.close()
    return jsonify({"error": "Check-out date cannot be before check-in date"}), 400
  if new_room_type not in allowed_room_types():
    conn.close()
    return jsonify({"error": "Invalid room type"}), 400
  if not new_room_no:
    conn.close()
    return jsonify({"error": "Room number is required"}), 400
  if new_room_no not in ROOM_NUMBERS:
    conn.close()
    return jsonify({"error": "Please select a valid room number"}), 400
  if booking["status"] == "Checked-in" and new_check_in_date != booking["check_in_date"]:
    conn.close()
    return jsonify({"error": "Checked-in reservations cannot change the original check-in date"}), 409

  room_conflict = conn.execute(
    """
    SELECT id FROM bookings
    WHERE hotel_id = ?
      AND room_no = ?
      AND id != ?
      AND status NOT IN ('Checked-out', 'Canceled')
      AND NOT (check_out_date <= ? OR check_in_date >= ?)
    LIMIT 1
    """,
    (booking["hotel_id"], new_room_no, booking_id, new_check_in_date, new_check_out_date)
  ).fetchone()
  if room_conflict:
    conn.close()
    return jsonify({"error": f"Room {new_room_no} is already assigned to an active stay"}), 409

  if booking["status"] == "Checked-in" and new_room_no != booking["room_no"]:
    set_room_status(conn, booking["hotel_id"], booking["room_no"], "Vacant Clean")
    set_room_status(conn, booking["hotel_id"], new_room_no, "Occupied Clean")

  conn.execute(
    """
    UPDATE bookings
    SET room_type = ?, room_no = ?, check_in_date = ?, check_out_date = ?
    WHERE id = ?
    """,
    (new_room_type, new_room_no, new_check_in_date, new_check_out_date, booking_id)
  )
  conn.commit()
  row = conn.execute(
    """
    SELECT id, hotel_id, guest_name, guest_phone, guest_address, document_id_type, document_id_number, market_source,
           room_type, room_no, occupant_count, nightly_rate,
           check_in_date, check_out_date, checked_in_at, checked_out_at, status, created_at
    FROM bookings
    WHERE id = ?
    """,
    (booking_id,)
  ).fetchone()
  result = build_booking_payload(conn, row)
  conn.close()
  return jsonify(result)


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
    SELECT id, hotel_id, status, check_in_date, check_out_date, checked_in_at, checked_out_at, nightly_rate
    FROM bookings
    WHERE id = ?
    """,
    (booking_id,)
  ).fetchone()
  if not booking:
    conn.close()
    return jsonify({"error": "Booking not found"}), 404
  if user["role"] != "admin" and booking["hotel_id"] != active_hotel_id_for_user(user):
    conn.close()
    return jsonify({"error": "Booking not found"}), 404
  if booking["status"] == "Canceled":
    conn.close()
    return jsonify({"error": "Canceled reservations cannot be changed"}), 409
  if booking["status"] != "Checked-in":
    conn.close()
    return jsonify({"error": "Only in-house (checked-in) reservations can be edited"}), 409
  if new_check_out_date < booking["check_in_date"]:
    conn.close()
    return jsonify({"error": "Check-out date cannot be before check-in date"}), 400
  if new_check_out_date == booking["check_out_date"]:
    conn.close()
    return jsonify({"error": "Choose a different check-out date"}), 400

  current_end = datetime.strptime(booking["check_out_date"], "%Y-%m-%d").date()
  new_end = datetime.strptime(new_check_out_date, "%Y-%m-%d").date()
  changed_nights = (new_end - current_end).days
  estimated_balance = round(changed_nights * float(booking["nightly_rate"] or 0), 2)
  conn.execute(
    "UPDATE bookings SET check_out_date = ? WHERE id = ?",
    (new_check_out_date, booking_id)
  )
  conn.commit()
  row = conn.execute(
    """
    SELECT id, hotel_id, guest_name, guest_phone, guest_address, document_id_type, document_id_number, market_source,
           room_type, room_no, occupant_count, nightly_rate,
           check_in_date, check_out_date, checked_in_at, checked_out_at, status, created_at
    FROM bookings WHERE id = ?
    """,
    (booking_id,)
  ).fetchone()
  payload = build_booking_payload(conn, row)
  conn.close()
  payload["extension_nights"] = changed_nights
  payload["extension_balance"] = estimated_balance
  return jsonify(payload)


@app.get("/api/payments")
@login_required
def list_payments(user):
  conn = get_db()
  payments = conn.execute(
    """
    SELECT p.id, p.booking_id, p.amount, p.method, p.addon, p.created_at
    FROM payments p
    JOIN bookings b ON b.id = p.booking_id
    WHERE b.hotel_id = ?
    ORDER BY p.id DESC
    """,
    (active_hotel_id_for_user(user),)
  ).fetchall()
  conn.close()
  return jsonify([dict(row) for row in payments])


@app.get("/api/rates")
@login_required
def list_rates(user):
  month = (request.args.get("month") or "").strip()
  if month:
    try:
      month, month_start, next_month = month_bounds(month)
    except ValueError:
      return jsonify({"error": "Month must be in YYYY-MM format"}), 400
  else:
    month = datetime.now(APP_TIMEZONE).strftime("%Y-%m")
    _, month_start, next_month = month_bounds(month)

  conn = get_db()
  hotel_id = active_hotel_id_for_user(user)
  defaults = conn.execute(
    """
    SELECT room_type, nightly_rate, updated_at
    FROM default_room_rates
    WHERE hotel_id = ?
    ORDER BY room_type
    """
  , (hotel_id,)).fetchall()
  rows = conn.execute(
    """
    SELECT id, rate_date, room_type, nightly_rate, updated_at
    FROM room_rates
    WHERE hotel_id = ? AND rate_date >= ? AND rate_date < ?
    ORDER BY rate_date, room_type
    """,
    (hotel_id, month_start.strftime("%Y-%m-%d"), next_month.strftime("%Y-%m-%d"))
  ).fetchall()
  conn.close()
  return jsonify({
    "month": month,
    "defaults": [dict(row) for row in defaults],
    "rates": [dict(row) for row in rows]
  })


@app.post("/api/rates")
@login_required
@roles_required({"admin", "manager"})
def save_rates(user):
  payload = request.get_json(silent=True) or {}
  conn = get_db()
  hotel_id = active_hotel_id_for_user(user)
  updated_defaults = []
  updated_rows = []
  defaults = payload.get("defaults")
  if isinstance(defaults, list):
    for entry in defaults:
      room_type = (entry.get("roomType") or "").strip()
      nightly_rate = entry.get("nightlyRate")
      if room_type not in allowed_room_types():
        conn.close()
        return jsonify({"error": "Invalid room type"}), 400
      try:
        nightly_rate = float(nightly_rate)
      except (TypeError, ValueError):
        conn.close()
        return jsonify({"error": "Nightly rate must be a number"}), 400
      if nightly_rate < 0:
        conn.close()
        return jsonify({"error": "Nightly rate cannot be negative"}), 400
      conn.execute(
        """
        INSERT INTO default_room_rates (hotel_id, room_type, nightly_rate, updated_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(hotel_id, room_type)
        DO UPDATE SET nightly_rate = excluded.nightly_rate, updated_at = excluded.updated_at
        """,
        (hotel_id, room_type, nightly_rate, utc_now_iso())
      )
      updated_defaults.append({"room_type": room_type, "nightly_rate": nightly_rate})

  rates = payload.get("rates")
  if isinstance(rates, list):
    for entry in rates:
      rate_date = (entry.get("rateDate") or "").strip()
      room_type = (entry.get("roomType") or "").strip()
      nightly_rate = entry.get("nightlyRate")
      if not parse_iso_date(rate_date):
        conn.close()
        return jsonify({"error": "Rate date must be YYYY-MM-DD"}), 400
      if room_type not in allowed_room_types():
        conn.close()
        return jsonify({"error": "Invalid room type"}), 400
      try:
        nightly_rate = float(nightly_rate)
      except (TypeError, ValueError):
        conn.close()
        return jsonify({"error": "Nightly rate must be a number"}), 400
      if nightly_rate < 0:
        conn.close()
        return jsonify({"error": "Nightly rate cannot be negative"}), 400
      conn.execute(
        """
        INSERT INTO room_rates (hotel_id, rate_date, room_type, nightly_rate, updated_at)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(hotel_id, rate_date, room_type)
        DO UPDATE SET nightly_rate = excluded.nightly_rate, updated_at = excluded.updated_at
        """,
        (hotel_id, rate_date, room_type, nightly_rate, utc_now_iso())
      )
      updated_rows.append({
        "rate_date": rate_date,
        "room_type": room_type,
        "nightly_rate": nightly_rate
      })
  if not updated_defaults and not updated_rows:
    conn.close()
    return jsonify({"error": "No rates were provided"}), 400
  conn.commit()
  conn.close()
  return jsonify({"defaults": updated_defaults, "updated": updated_rows})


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

  if amount == 0:
    return jsonify({"error": "Amount cannot be 0"}), 400

  conn = get_db()
  booking = conn.execute(
    """
    SELECT id, hotel_id, guest_name, guest_phone, room_type, room_no, occupant_count, nightly_rate,
           check_in_date, check_out_date, checked_in_at, checked_out_at, status, created_at
    FROM bookings WHERE id = ?
    """,
    (booking_id,)
  ).fetchone()
  if not booking:
    conn.close()
    return jsonify({"error": "Booking not found"}), 404
  if user["role"] != "admin" and booking["hotel_id"] != active_hotel_id_for_user(user):
    conn.close()
    return jsonify({"error": "Booking not found"}), 404
  if booking["status"] in {"Checked-out", "Canceled"}:
    conn.close()
    return jsonify({"error": f"{booking['status']} reservations cannot collect more payments"}), 409

  cursor = conn.execute(
    """
    INSERT INTO payments (booking_id, amount, method, addon, created_at)
    VALUES (?, ?, ?, ?, ?)
    """,
    (booking_id, amount, method, addon, utc_now_iso())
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
  booking_payload = build_booking_payload(conn, booking)
  conn.close()
  return jsonify({"payment": dict(row), "booking": booking_payload}), 201


@app.post("/api/bookings/<int:booking_id>/charges")
@login_required
@roles_required({"admin", "frontdesk", "manager"})
def create_charge(user, booking_id):
  payload = request.get_json(silent=True) or {}
  description = (payload.get("description") or "").strip()
  amount = payload.get("amount")

  if not description or amount is None:
    return jsonify({"error": "Charge description and amount are required"}), 400
  try:
    amount = float(amount)
  except (TypeError, ValueError):
    return jsonify({"error": "Charge amount must be a number"}), 400
  if amount == 0:
    return jsonify({"error": "Charge amount cannot be 0"}), 400

  conn = get_db()
  booking = conn.execute(
    """
    SELECT id, hotel_id, guest_name, guest_phone, guest_address, document_id_type, document_id_number, market_source,
           room_type, room_no, occupant_count, nightly_rate,
           check_in_date, check_out_date, checked_in_at, checked_out_at, status, created_at
    FROM bookings WHERE id = ?
    """,
    (booking_id,)
  ).fetchone()
  if not booking:
    conn.close()
    return jsonify({"error": "Booking not found"}), 404
  if user["role"] != "admin" and booking["hotel_id"] != active_hotel_id_for_user(user):
    conn.close()
    return jsonify({"error": "Booking not found"}), 404
  if booking["status"] in {"Checked-out", "Canceled"}:
    conn.close()
    return jsonify({"error": f"{booking['status']} reservations cannot add charges"}), 409

  cursor = conn.execute(
    """
    INSERT INTO booking_charges (booking_id, description, amount, created_at)
    VALUES (?, ?, ?, ?)
    """,
    (booking_id, description, amount, utc_now_iso())
  )
  conn.commit()
  charge_row = conn.execute(
    """
    SELECT id, booking_id, description, amount, created_at
    FROM booking_charges WHERE id = ?
    """,
    (cursor.lastrowid,)
  ).fetchone()
  booking_payload = build_booking_payload(conn, booking)
  conn.close()
  return jsonify({"charge": dict(charge_row), "booking": booking_payload}), 201


@app.post("/api/bookings/<int:booking_id>/cancel")
@login_required
@roles_required({"admin", "frontdesk", "manager"})
def cancel_booking(user, booking_id):
  conn = get_db()
  booking = conn.execute(
    """
    SELECT id, hotel_id, room_no, status
    FROM bookings WHERE id = ?
    """,
    (booking_id,)
  ).fetchone()
  if not booking:
    conn.close()
    return jsonify({"error": "Booking not found"}), 404
  if user["role"] != "admin" and booking["hotel_id"] != active_hotel_id_for_user(user):
    conn.close()
    return jsonify({"error": "Booking not found"}), 404
  if booking["status"] == "Checked-out":
    conn.close()
    return jsonify({"error": "Checked-out reservations cannot be canceled"}), 409
  if booking["status"] == "Checked-in":
    conn.close()
    return jsonify({"error": "Checked-in reservations must be checked out before cancellation"}), 409
  if booking["status"] == "Canceled":
    conn.close()
    return jsonify({"error": "Reservation already canceled"}), 409

  conn.execute("UPDATE bookings SET status = 'Canceled' WHERE id = ?", (booking_id,))
  set_room_status(conn, booking["hotel_id"], booking["room_no"], "Vacant Clean")
  conn.commit()
  row = conn.execute(
    """
    SELECT id, hotel_id, guest_name, guest_phone, guest_address, document_id_type, document_id_number, market_source,
           room_type, room_no, occupant_count, nightly_rate,
           check_in_date, check_out_date, checked_in_at, checked_out_at, status, created_at
    FROM bookings WHERE id = ?
    """,
    (booking_id,)
  ).fetchone()
  payload = build_booking_payload(conn, row)
  conn.close()
  return jsonify(payload)


@app.post("/api/bookings/<int:booking_id>/taxes")
@login_required
@roles_required({"admin", "frontdesk", "manager"})
def update_booking_taxes(user, booking_id):
  payload = request.get_json(silent=True) or {}
  taxes = payload.get("taxes")
  if not isinstance(taxes, list):
    return jsonify({"error": "Taxes payload must be a list"}), 400

  conn = get_db()
  booking = conn.execute(
    """
    SELECT id, hotel_id, guest_name, guest_phone, guest_address, document_id_type, document_id_number, market_source,
           room_type, room_no, occupant_count, nightly_rate,
           check_in_date, check_out_date, checked_in_at, checked_out_at, status, created_at
    FROM bookings WHERE id = ?
    """,
    (booking_id,)
  ).fetchone()
  if not booking:
    conn.close()
    return jsonify({"error": "Booking not found"}), 404
  if user["role"] != "admin" and booking["hotel_id"] != active_hotel_id_for_user(user):
    conn.close()
    return jsonify({"error": "Booking not found"}), 404

  valid_tax_ids = {
    row["id"] for row in conn.execute(
      "SELECT id FROM hotel_taxes WHERE hotel_id = ? AND active = 1",
      (booking["hotel_id"],)
    ).fetchall()
  }
  for item in taxes:
    tax_id = item.get("taxId")
    enabled = item.get("enabled")
    try:
      tax_id = int(tax_id)
    except (TypeError, ValueError):
      conn.close()
      return jsonify({"error": "Invalid tax ID"}), 400
    if tax_id not in valid_tax_ids:
      conn.close()
      return jsonify({"error": "Tax does not belong to this hotel"}), 400
    conn.execute(
      """
      INSERT INTO booking_tax_selections (booking_id, tax_id, enabled, updated_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(booking_id, tax_id)
      DO UPDATE SET enabled = excluded.enabled, updated_at = excluded.updated_at
      """,
      (booking_id, tax_id, 1 if bool(enabled) else 0, utc_now_iso())
    )

  conn.commit()
  refreshed = conn.execute(
    """
    SELECT id, hotel_id, guest_name, guest_phone, guest_address, document_id_type, document_id_number, market_source,
           room_type, room_no, occupant_count, nightly_rate,
           check_in_date, check_out_date, checked_in_at, checked_out_at, status, created_at
    FROM bookings WHERE id = ?
    """,
    (booking_id,)
  ).fetchone()
  result = build_booking_payload(conn, refreshed)
  conn.close()
  return jsonify(result)


@app.get("/api/stats")
@login_required
def stats(user):
  conn = get_db()
  today = today_iso()
  hotel_id = active_hotel_id_for_user(user)
  total_bookings = conn.execute(
    "SELECT COUNT(*) AS c FROM bookings WHERE hotel_id = ? AND status != 'Canceled'",
    (hotel_id,)
  ).fetchone()["c"]
  active_stays = conn.execute("SELECT COUNT(*) AS c FROM bookings WHERE hotel_id = ? AND status = 'Checked-in'", (hotel_id,)).fetchone()["c"]
  checked_out = conn.execute("SELECT COUNT(*) AS c FROM bookings WHERE hotel_id = ? AND status = 'Checked-out'", (hotel_id,)).fetchone()["c"]
  total_revenue = conn.execute(
    """
    SELECT COALESCE(SUM(p.amount), 0) AS total
    FROM payments p JOIN bookings b ON b.id = p.booking_id
    WHERE b.hotel_id = ?
    """,
    (hotel_id,)
  ).fetchone()["total"]
  arrivals_today = conn.execute(
    "SELECT COUNT(*) AS c FROM bookings WHERE hotel_id = ? AND check_in_date = ? AND status = 'Reserved'",
    (hotel_id, today)
  ).fetchone()["c"]
  departures_today = conn.execute(
    """
    SELECT COUNT(*) AS c FROM bookings
    WHERE hotel_id = ?
      AND status = 'Checked-in'
      AND check_out_date = ?
      AND checked_out_at IS NULL
    """,
    (hotel_id, today)
  ).fetchone()["c"]
  stayovers_today = conn.execute(
    """
    SELECT COUNT(*) AS c FROM bookings
    WHERE hotel_id = ?
      AND status = 'Checked-in'
      AND check_in_date <= ?
      AND check_out_date > ?
      AND checked_out_at IS NULL
    """,
    (hotel_id, today, today)
  ).fetchone()["c"]
  room_counts = room_status_counts(conn, hotel_id)
  conn.close()
  return jsonify(
    {
      "totalBookings": total_bookings,
      "activeStays": active_stays,
      "checkedOut": checked_out,
      "totalRevenue": total_revenue,
      "arrivalsToday": arrivals_today,
      "stayoversToday": stayovers_today,
      "departuresToday": departures_today,
      **room_counts
    }
  )


@app.get("/api/reports/monthly")
@login_required
@roles_required({"admin", "manager"})
def monthly_report(user):
  month = (request.args.get("month") or "").strip()
  try:
    month, month_start, next_month = month_bounds(month)
  except ValueError:
    return jsonify({"error": "Month must be in YYYY-MM format"}), 400

  month_start_iso = month_start.isoformat()
  next_month_iso = next_month.isoformat()
  month_start_date = month_start.strftime("%Y-%m-%d")
  next_month_date = next_month.strftime("%Y-%m-%d")

  conn = get_db()
  hotel_id = active_hotel_id_for_user(user)
  bookings_created = conn.execute(
    "SELECT COUNT(*) AS c FROM bookings WHERE hotel_id = ? AND created_at >= ? AND created_at < ?",
    (hotel_id, month_start_iso, next_month_iso)
  ).fetchone()["c"]
  checkins_in_month = conn.execute(
    "SELECT COUNT(*) AS c FROM bookings WHERE hotel_id = ? AND check_in_date >= ? AND check_in_date < ?",
    (hotel_id, month_start_date, next_month_date)
  ).fetchone()["c"]
  departures_in_month = conn.execute(
    "SELECT COUNT(*) AS c FROM bookings WHERE hotel_id = ? AND check_out_date >= ? AND check_out_date < ?",
    (hotel_id, month_start_date, next_month_date)
  ).fetchone()["c"]
  payments_count = conn.execute(
    """
    SELECT COUNT(*) AS c
    FROM payments p JOIN bookings b ON b.id = p.booking_id
    WHERE b.hotel_id = ? AND p.created_at >= ? AND p.created_at < ?
    """,
    (hotel_id, month_start_iso, next_month_iso)
  ).fetchone()["c"]
  revenue = conn.execute(
    """
    SELECT COALESCE(SUM(p.amount), 0) AS total
    FROM payments p JOIN bookings b ON b.id = p.booking_id
    WHERE b.hotel_id = ? AND p.created_at >= ? AND p.created_at < ?
    """,
    (hotel_id, month_start_iso, next_month_iso)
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


@app.get("/api/bank")
@login_required
def bank_status(user):
  conn = get_db()
  summary = bank_summary_for_date(conn, active_hotel_id_for_user(user), today_iso())
  conn.close()
  return jsonify(summary)


@app.post("/api/bank/open")
@login_required
@roles_required({"admin", "frontdesk", "manager"})
def open_bank(user):
  payload = request.get_json(silent=True) or {}
  opening_amount = payload.get("openingAmount", 0)
  try:
    opening_amount = round(float(opening_amount or 0), 2)
  except (TypeError, ValueError):
    return jsonify({"error": "Opening amount must be numeric"}), 400

  conn = get_db()
  hotel_id = active_hotel_id_for_user(user)
  bank_date = today_iso()
  existing = conn.execute(
    "SELECT id FROM bank_sessions WHERE hotel_id = ? AND bank_date = ?",
    (hotel_id, bank_date)
  ).fetchone()
  if existing:
    conn.close()
    return jsonify({"error": "Bank is already open for today"}), 409
  conn.execute(
    """
    INSERT INTO bank_sessions (hotel_id, bank_date, opening_amount, opened_at)
    VALUES (?, ?, ?, ?)
    """,
    (hotel_id, bank_date, opening_amount, utc_now_iso())
  )
  conn.commit()
  summary = bank_summary_for_date(conn, hotel_id, bank_date)
  conn.close()
  return jsonify(summary), 201


@app.post("/api/bank/close")
@login_required
@roles_required({"admin", "frontdesk", "manager"})
def close_bank(user):
  conn = get_db()
  hotel_id = active_hotel_id_for_user(user)
  bank_date = today_iso()
  session_row = conn.execute(
    "SELECT id, closed_at FROM bank_sessions WHERE hotel_id = ? AND bank_date = ?",
    (hotel_id, bank_date)
  ).fetchone()
  if not session_row:
    conn.close()
    return jsonify({"error": "Open the bank first"}), 409
  if session_row["closed_at"]:
    summary = bank_summary_for_date(conn, hotel_id, bank_date)
    conn.close()
    return jsonify(summary)
  summary = bank_summary_for_date(conn, hotel_id, bank_date)
  conn.execute(
    """
    UPDATE bank_sessions
    SET closed_at = ?, closing_cash = ?, closing_card = ?, closing_total = ?
    WHERE id = ?
    """,
    (utc_now_iso(), summary["cashTotal"], summary["cardTotal"], summary["total"], session_row["id"])
  )
  conn.commit()
  updated_summary = bank_summary_for_date(conn, hotel_id, bank_date)
  conn.close()
  return jsonify(updated_summary)


init_db()


if __name__ == "__main__":
  app.run(host="0.0.0.0", port=int(os.getenv("PORT", "8000")), debug=False)
