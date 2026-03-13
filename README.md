# World Class LLC Hotel Operations

Production-ready starter for hotel operations with:
- Role-based logins (`admin`, `frontdesk`, `manager`)
- Booking and stay lifecycle (`Reserved`, `Checked-in`, `Checked-out`)
- Payment recording (`Cash`, `Card`) with add-ons
- Daily operations counters (`Arrivals Today`, `Stayovers Today`, `Departures Today`)
- Persistent SQLite storage
- Server-side permissions and session-based authentication
- Auto archival after 30 days to Excel (`archives/*.xlsx`) with old data cleanup
  (falls back to Excel-compatible `.csv` if `openpyxl` is not installed)

## Access Model
- `admin`: full access (users, operations, reports, archive)
- `manager`: operations + business tracking/reports
- `frontdesk` (worker): check-ins/check-outs/bookings/payments

## Stack
- Python 3
- Flask
- SQLite
- HTML/CSS/Vanilla JS frontend

## 1. Local Run

```bash
cd /Users/apple/Documents/New\ project\ 2
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python3 app.py
```

Open: [http://localhost:8000](http://localhost:8000)

## 2. Default Credentials

Current default logins:
- `admin / admin`
- `frontdesk / frontdesk`
- `manager / manager`

Important:
- This is intentionally non-secure for quick setup/demo.
- Change credentials before exposing the app publicly.

## 3. Real Production Checklist

1. Set `APP_SECRET_KEY` to a long random value.
2. Set `SESSION_COOKIE_SECURE=true` when using HTTPS.
3. Put app behind HTTPS (Nginx, Caddy, or cloud platform TLS).
4. Restrict server/network access with firewall rules.
5. Back up `hotel.db` daily.
6. Move from SQLite to PostgreSQL for multi-branch or high traffic use.

## 4. Render Deployment (Public URL)

This repo includes [render.yaml](/Users/apple/Documents/New project 2/render.yaml) for Blueprint deploy.

1. Push this project to GitHub.
2. In Render: `New +` -> `Blueprint`.
3. Select your repo.
4. Render reads `render.yaml` and creates:
   - Web service
   - Persistent disk mounted at `/var/data`
5. Deploy.
6. Open the Render URL and login.

Render notes:
- Uses `gunicorn` start command.
- DB path is persisted on disk: `/var/data/hotel.db`
- Archive folder is persisted: `/var/data/archives`

## 5. API Summary

- `POST /api/login`
- `POST /api/logout`
- `GET /api/me`
- `POST /api/users` (`admin` only, creates `frontdesk` or `manager`)
- `POST /api/admin/archive/run` (`admin` only, manual archive trigger)
- `GET /api/bookings`
- `POST /api/bookings` (`admin`, `frontdesk`)
- `POST /api/bookings/<id>/checkin` (`admin`, `frontdesk`)
- `POST /api/bookings/<id>/checkout` (`admin`, `frontdesk`)
- `GET /api/payments`
- `POST /api/payments` (`admin`, `frontdesk`)
- `GET /api/stats`

## 6. Current Limitations

- No audit log yet
- No invoice PDF generation yet
- No card gateway integration (records payment method only)

If needed, next upgrade can include:
- Real card gateway (Stripe/Razorpay)
- User management screen
- Audit logs and shift reports
- PostgreSQL migration

## 7. Share With Friend (Different Location)

After Render deploy, share your Render HTTPS URL.
Your friend can use it from any location.
