CREATE TABLE IF NOT EXISTS hotels (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  role TEXT NOT NULL CHECK(role IN ('admin', 'frontdesk', 'manager')),
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  hotel_id INTEGER,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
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
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL,
  amount REAL NOT NULL,
  method TEXT NOT NULL CHECK(method IN ('Cash', 'Card')),
  addon TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (booking_id) REFERENCES bookings(id)
);

CREATE TABLE IF NOT EXISTS room_rates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  hotel_id INTEGER NOT NULL,
  rate_date TEXT NOT NULL,
  room_type TEXT NOT NULL,
  nightly_rate REAL NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(hotel_id, rate_date, room_type),
  FOREIGN KEY (hotel_id) REFERENCES hotels(id)
);

CREATE TABLE IF NOT EXISTS default_room_rates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  hotel_id INTEGER NOT NULL,
  room_type TEXT NOT NULL,
  nightly_rate REAL NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(hotel_id, room_type),
  FOREIGN KEY (hotel_id) REFERENCES hotels(id)
);

CREATE TABLE IF NOT EXISTS hotel_taxes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  hotel_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  level TEXT NOT NULL,
  tax_type TEXT NOT NULL CHECK(tax_type IN ('percent', 'fixed')),
  amount REAL NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  UNIQUE(hotel_id, code),
  FOREIGN KEY (hotel_id) REFERENCES hotels(id)
);

CREATE TABLE IF NOT EXISTS booking_tax_selections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL,
  tax_id INTEGER NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL,
  UNIQUE(booking_id, tax_id),
  FOREIGN KEY (booking_id) REFERENCES bookings(id),
  FOREIGN KEY (tax_id) REFERENCES hotel_taxes(id)
);

CREATE TABLE IF NOT EXISTS booking_charges (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL,
  description TEXT NOT NULL,
  amount REAL NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (booking_id) REFERENCES bookings(id)
);

CREATE TABLE IF NOT EXISTS room_inventory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  hotel_id INTEGER NOT NULL,
  room_no TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('Vacant Clean', 'Vacant Dirty', 'Occupied Clean', 'Occupied Dirty', 'Out of Order')),
  updated_at TEXT NOT NULL,
  UNIQUE(hotel_id, room_no),
  FOREIGN KEY (hotel_id) REFERENCES hotels(id)
);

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
  UNIQUE(hotel_id, bank_date),
  FOREIGN KEY (hotel_id) REFERENCES hotels(id)
);
