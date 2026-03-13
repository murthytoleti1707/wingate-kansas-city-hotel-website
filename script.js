const permissionMap = {
  admin: { canAddBooking: true, canPayment: true, canCheckOut: true, title: "Admin" },
  frontdesk: { canAddBooking: true, canPayment: true, canCheckOut: true, title: "Front Desk (Worker)" },
  manager: { canAddBooking: true, canPayment: true, canCheckOut: true, title: "Manager" }
};

const state = {
  currentUser: null,
  bookings: [],
  payments: [],
  stats: {
    totalBookings: 0,
    activeStays: 0,
    checkedOut: 0,
    totalRevenue: 0,
    arrivalsToday: 0,
    stayoversToday: 0,
    departuresToday: 0
  },
  monthly: {
    month: "",
    bookingsCreated: 0,
    checkIns: 0,
    departures: 0,
    paymentsCount: 0,
    revenue: 0
  },
  bookingFilter: "all",
  activePage: "operations",
  selectedReservationId: null
};

const loginView = document.getElementById("loginView");
const dashboardView = document.getElementById("dashboardView");
const loginForm = document.getElementById("loginForm");
const bookingForm = document.getElementById("bookingForm");
const paymentForm = document.getElementById("paymentForm");
const selectedBookingIdInput = document.getElementById("selectedBookingId");
const selectedBookingLabelInput = document.getElementById("selectedBookingLabel");
const extendStayForm = document.getElementById("extendStayForm");
const extendBookingIdInput = document.getElementById("extendBookingId");
const extendBookingLabelInput = document.getElementById("extendBookingLabel");
const extendCheckOutDateInput = document.getElementById("extendCheckOutDate");
const bookingTableBody = document.getElementById("bookingTableBody");
const bookingSummary = document.getElementById("bookingSummary");
const clearFilterBtn = document.getElementById("clearFilterBtn");
const welcomeText = document.getElementById("welcomeText");
const dashboardTitle = document.getElementById("dashboardTitle");
const statsGrid = document.getElementById("statsGrid");
const roleBadge = document.getElementById("roleBadge");
const logoutBtn = document.getElementById("logoutBtn");
const flashMessage = document.getElementById("flashMessage");
const loginFlash = document.getElementById("loginFlash");
const navOpsBtn = document.getElementById("navOpsBtn");
const navBookingsBtn = document.getElementById("navBookingsBtn");
const operationsPage = document.getElementById("operationsPage");
const bookingsPage = document.getElementById("bookingsPage");
const reservationPage = document.getElementById("reservationPage");
const backToBookingsBtn = document.getElementById("backToBookingsBtn");
const staffPanel = document.getElementById("staffPanel");
const staffForm = document.getElementById("staffForm");
const archiveBtn = document.getElementById("archiveBtn");
const monthlyPanel = document.getElementById("monthlyPanel");
const monthlyGrid = document.getElementById("monthlyGrid");
const monthInput = document.getElementById("monthInput");
const drilldownPanel = document.getElementById("drilldownPanel");
const drilldownTitle = document.getElementById("drilldownTitle");
const drilldownHint = document.getElementById("drilldownHint");
const drilldownTableBody = document.getElementById("drilldownTableBody");
const arrivingCount = document.getElementById("arrivingCount");
const departingCount = document.getElementById("departingCount");
const stayoversCount = document.getElementById("stayoversCount");
const vacantCleanCount = document.getElementById("vacantCleanCount");
const vacantDirtyCount = document.getElementById("vacantDirtyCount");
const occupiedCleanCount = document.getElementById("occupiedCleanCount");
const occupiedDirtyCount = document.getElementById("occupiedDirtyCount");
const newReservationBtn = document.getElementById("newReservationBtn");
const walkInBtn = document.getElementById("walkInBtn");
const checkInSelectedBtn = document.getElementById("checkInSelectedBtn");
const reservationDetailPanel = document.getElementById("reservationDetailPanel");
const reservationDetailHeader = document.getElementById("reservationDetailHeader");
const reservationDetailMeta = document.getElementById("reservationDetailMeta");
const reservationPaymentList = document.getElementById("reservationPaymentList");
const checkInDateInput = document.getElementById("checkInDate");
const checkOutDateInput = document.getElementById("checkOutDate");

const HOTEL_TOTAL_ROOMS = 100;

function formatDate(dateStr) {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });
}

function formatDateTime(dateStr) {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleString("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}


function showFlash(message, type = "success") {
  const target = loginView.classList.contains("hidden") ? flashMessage : loginFlash;
  if (!target) return;
  target.textContent = message;
  target.classList.remove("hidden", "error", "success");
  target.classList.add(type);
}

function clearFlash() {
  for (const el of [flashMessage, loginFlash]) {
    if (!el) continue;
    el.classList.add("hidden");
    el.classList.remove("error", "success");
    el.textContent = "";
  }
}

function setActivePage(page) {
  state.activePage = page;
  if (operationsPage) operationsPage.classList.toggle("hidden", page !== "operations");
  if (bookingsPage) bookingsPage.classList.toggle("hidden", page !== "bookings");
  if (reservationPage) reservationPage.classList.toggle("hidden", page !== "reservation");
  if (navOpsBtn) navOpsBtn.classList.toggle("active-tab", page === "operations");
  if (navBookingsBtn) navBookingsBtn.classList.toggle("active-tab", page === "bookings");
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    method: options.method || "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data.error || `Request failed with status ${response.status}`;
    throw new Error(message);
  }
  return data;
}

function renderStats() {
  statsGrid.innerHTML = `
    <article class="stat-card ${state.bookingFilter === "all" ? "active-stat" : ""}" data-filter="all">
      <p>Total Bookings</p>
      <h4>${state.stats.totalBookings}</h4>
    </article>
    <article class="stat-card ${state.bookingFilter === "checked-in" ? "active-stat" : ""}" data-filter="checked-in">
      <p>Active Stays</p>
      <h4>${state.stats.activeStays}</h4>
    </article>
    <article class="stat-card ${state.bookingFilter === "checked-out" ? "active-stat" : ""}" data-filter="checked-out">
      <p>Checked-out</p>
      <h4>${state.stats.checkedOut}</h4>
    </article>
    <article class="stat-card ${state.bookingFilter === "all" ? "active-stat" : ""}" data-filter="all">
      <p>Revenue (USD)</p>
      <h4>$ ${Number(state.stats.totalRevenue).toLocaleString("en-US")}</h4>
    </article>
    <article class="stat-card ${state.bookingFilter === "arrivals" ? "active-stat" : ""}" data-filter="arrivals">
      <p>Arrivals Today</p>
      <h4>${state.stats.arrivalsToday}</h4>
    </article>
    <article class="stat-card ${state.bookingFilter === "stayovers" ? "active-stat" : ""}" data-filter="stayovers">
      <p>Stayovers Today</p>
      <h4>${state.stats.stayoversToday}</h4>
    </article>
    <article class="stat-card ${state.bookingFilter === "departures" ? "active-stat" : ""}" data-filter="departures">
      <p>Departures (Checked-out)</p>
      <h4>${state.stats.departuresToday}</h4>
    </article>
  `;
}

function renderMonthly() {
  if (!monthlyGrid) return;
  monthlyGrid.innerHTML = `
    <article class="stat-card">
      <p>Bookings Created</p>
      <h4>${state.monthly.bookingsCreated}</h4>
    </article>
    <article class="stat-card">
      <p>Check-ins (Month)</p>
      <h4>${state.monthly.checkIns}</h4>
    </article>
    <article class="stat-card">
      <p>Departures (Month)</p>
      <h4>${state.monthly.departures}</h4>
    </article>
    <article class="stat-card">
      <p>Payments Recorded</p>
      <h4>${state.monthly.paymentsCount}</h4>
    </article>
    <article class="stat-card">
      <p>Revenue (USD)</p>
      <h4>$ ${Number(state.monthly.revenue).toLocaleString("en-US")}</h4>
    </article>
  `;
}

function renderOperationsWidgets() {
  const today = new Date().toISOString().slice(0, 10);
  const arriving = state.bookings.filter(
    (b) => b.check_in_date === today && b.status !== "Checked-out"
  ).length;
  const departing = state.bookings.filter(
    (b) => b.check_out_date === today && b.status !== "Checked-out"
  ).length;
  const stayovers = state.bookings.filter(
    (b) => b.status === "Checked-in" && b.check_in_date < today && b.check_out_date > today
  ).length;

  const occupiedClean = state.bookings.filter((b) => b.status === "Checked-in").length;
  const occupiedDirty = state.bookings.filter(
    (b) => b.status === "Checked-out" && b.check_out_date === today
  ).length;
  const vacantDirty = 0;
  const vacantClean = Math.max(HOTEL_TOTAL_ROOMS - occupiedClean - occupiedDirty - vacantDirty, 0);

  if (arrivingCount) arrivingCount.textContent = String(arriving);
  if (departingCount) departingCount.textContent = String(departing);
  if (stayoversCount) stayoversCount.textContent = String(stayovers);
  if (vacantCleanCount) vacantCleanCount.textContent = String(vacantClean);
  if (vacantDirtyCount) vacantDirtyCount.textContent = String(vacantDirty);
  if (occupiedCleanCount) occupiedCleanCount.textContent = String(occupiedClean);
  if (occupiedDirtyCount) occupiedDirtyCount.textContent = String(occupiedDirty);
}

function getFilteredBookings() {
  const today = new Date().toISOString().slice(0, 10);
  switch (state.bookingFilter) {
    case "checked-in":
      return state.bookings.filter((b) => b.status === "Checked-in");
    case "checked-out":
      return state.bookings.filter((b) => b.status === "Checked-out");
    case "arrivals":
      return state.bookings.filter((b) => b.check_in_date === today && b.status === "Checked-in");
    case "stayovers":
      return state.bookings.filter(
        (b) => b.status === "Checked-in" && b.check_in_date < today && b.check_out_date > today
      );
    case "departures":
      return state.bookings.filter((b) => b.status === "Checked-out");
    default:
      return state.bookings;
  }
}

function renderDrilldown() {
  if (!drilldownPanel || !drilldownTableBody) return;
  const today = new Date().toISOString().slice(0, 10);
  let rows = [];
  let title = "Detail View";
  let hint = "Bookings matching selected tile.";

  if (state.bookingFilter === "arrivals") {
    title = "Arrivals Today";
    hint = "Rooms expected to arrive today.";
    rows = state.bookings.filter((b) => b.check_in_date === today);
  } else if (state.bookingFilter === "stayovers") {
    title = "Active Stayovers";
    hint = "Guests currently staying over (active days).";
    rows = state.bookings.filter(
      (b) => b.status === "Checked-in" && b.check_in_date < today && b.check_out_date > today
    );
  } else if (state.bookingFilter === "departures") {
    title = "Checkout Rooms & Arrivals Today";
    hint = "Combined list for today's departures and arrivals.";
    const departures = state.bookings
      .filter((b) => b.check_out_date === today && b.status !== "Checked-out")
      .map((b) => ({ ...b, _tag: "Checkout" }));
    const arrivals = state.bookings
      .filter((b) => b.check_in_date === today && b.status !== "Checked-out")
      .map((b) => ({ ...b, _tag: "Arrival" }));
    rows = [...departures, ...arrivals];
  } else if (state.bookingFilter === "checked-in") {
    title = "Checked-in Rooms";
    rows = state.bookings.filter((b) => b.status === "Checked-in");
  } else if (state.bookingFilter === "checked-out") {
    title = "Checked-out Rooms";
    rows = state.bookings.filter((b) => b.status === "Checked-out");
  } else {
    drilldownPanel.classList.add("hidden");
    return;
  }

  drilldownPanel.classList.remove("hidden");
  if (drilldownTitle) drilldownTitle.textContent = title;
  if (drilldownHint) drilldownHint.textContent = hint;

  if (!rows.length) {
    drilldownTableBody.innerHTML = `<tr><td colspan="6" class="empty">No records found.</td></tr>`;
    return;
  }

  drilldownTableBody.innerHTML = rows
    .map((b) => `
      <tr>
        <td>${b.id}</td>
        <td>${b.guest_name}${b._tag ? ` (${b._tag})` : ""}</td>
        <td>${b.room_type} (${b.room_no})</td>
        <td>${formatDate(b.check_in_date)}</td>
        <td>${formatDate(b.check_out_date)}</td>
        <td>${b.status}</td>
      </tr>
    `)
    .join("");
}

function renderBookings() {
  const filteredBookings = getFilteredBookings();
  if (!filteredBookings.length) {
    const message = state.bookingFilter === "all"
      ? "No bookings available."
      : "No bookings found for selected filter.";
    bookingTableBody.innerHTML = `<tr><td colspan="8" class="empty">${message}</td></tr>`;
    if (bookingSummary) {
      bookingSummary.textContent = message;
    }
    if (clearFilterBtn) {
      clearFilterBtn.classList.toggle("hidden", state.bookingFilter === "all");
    }
    return;
  }

  const rolePermissions = permissionMap[state.currentUser.role];
  const paymentSummaryByBooking = state.payments.reduce((acc, payment) => {
    const id = payment.booking_id;
    if (!acc[id]) {
      acc[id] = { total: 0, count: 0, lastMethod: "", addonCount: 0 };
    }
    acc[id].total += Number(payment.amount || 0);
    acc[id].count += 1;
    acc[id].lastMethod = payment.method || "";
    if (payment.addon && payment.addon !== "None") {
      acc[id].addonCount += 1;
    }
    return acc;
  }, {});

  bookingTableBody.innerHTML = filteredBookings
    .map((booking) => {
      const statusClass = booking.status === "Checked-in"
        ? "status-in"
        : booking.status === "Checked-out"
          ? "status-out"
          : "status-reserved";

      const buttons = [];
      buttons.push(`<button class="btn btn-small btn-secondary open-btn" data-id="${booking.id}">Open</button>`);
      if (booking.status !== "Checked-out" && rolePermissions.canCheckOut) {
        buttons.push(`<button class="btn btn-small checkin-btn" data-id="${booking.id}">Mark Check-in</button>`);
        buttons.push(`<button class="btn btn-small checkout-btn" data-id="${booking.id}">Mark Check-out</button>`);
      }
      if (booking.status === "Checked-in") {
        buttons.push(`<button class="btn btn-small btn-secondary editstay-btn" data-id="${booking.id}">Edit Stay</button>`);
      }
      if (booking.status === "Checked-in" || booking.status === "Checked-out") {
        buttons.push(`<button class="btn btn-small btn-secondary print-btn" data-id="${booking.id}">Print</button>`);
      }
      const actions = buttons.length ? `<div class="actions">${buttons.join("")}</div>` : "View Only";

      const paymentSummary = paymentSummaryByBooking[booking.id];
      const paymentCell = paymentSummary
        ? `<div class="payment-merged">
             <strong>$${paymentSummary.total.toLocaleString("en-US")}</strong>
             <span>${paymentSummary.count} payment(s)</span>
             <span>Last: ${paymentSummary.lastMethod}</span>
             <span>Add-ons: ${paymentSummary.addonCount}</span>
           </div>`
        : `<span class="muted">No payment</span>`;

      return `
        <tr data-id="${booking.id}">
          <td>${booking.id}</td>
          <td>${booking.guest_name}</td>
          <td>${booking.room_type} (${booking.room_no})</td>
          <td>${formatDate(booking.check_in_date)}</td>
          <td>${formatDate(booking.check_out_date)}</td>
          <td><span class="status-badge ${statusClass}">${booking.status}</span></td>
          <td>${paymentCell}</td>
          <td>${actions}</td>
        </tr>
      `;
    })
    .join("");

  if (bookingSummary) {
    bookingSummary.textContent = `Showing ${filteredBookings.length} booking(s).`;
  }
  if (clearFilterBtn) {
    clearFilterBtn.classList.toggle("hidden", state.bookingFilter === "all");
  }
}

function selectBookingForPayment(bookingId) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    showFlash("Booking not found.", "error");
    return;
  }
  if (selectedBookingIdInput) {
    selectedBookingIdInput.value = String(booking.id);
  }
  if (selectedBookingLabelInput) {
    selectedBookingLabelInput.value = `#${booking.id} - ${booking.guest_name} (${booking.room_type} ${booking.room_no})`;
  }
  state.selectedReservationId = booking.id;
  setActivePage("reservation");
  renderReservationDetail();
}

function renderReservationDetail() {
  if (!reservationDetailPanel || !reservationDetailMeta || !reservationPaymentList || !reservationDetailHeader) return;
  const bookingId = Number(state.selectedReservationId || 0);
  if (!bookingId) {
    reservationDetailPanel.classList.add("hidden");
    return;
  }

  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    reservationDetailPanel.classList.add("hidden");
    return;
  }

  reservationDetailPanel.classList.remove("hidden");
  reservationDetailHeader.textContent = `Reservation #${booking.id} - ${booking.guest_name}`;
  reservationDetailMeta.innerHTML = `
    <p><strong>Room:</strong> ${booking.room_type} (${booking.room_no})</p>
    <p><strong>Stay:</strong> ${formatDate(booking.check_in_date)} to ${formatDate(booking.check_out_date)}</p>
    <p><strong>Status:</strong> ${booking.status}</p>
  `;

  const payments = state.payments
    .filter((p) => p.booking_id === booking.id)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  if (!payments.length) {
    reservationPaymentList.innerHTML = `<li class="empty">No payments recorded for this reservation.</li>`;
    return;
  }
  reservationPaymentList.innerHTML = payments
    .map((p) => `<li><strong>$${Number(p.amount).toLocaleString("en-US")}</strong> | ${p.method} | Add-on: ${p.addon} | ${formatDateTime(p.created_at)}</li>`)
    .join("");
}

function selectBookingForExtend(bookingId) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    showFlash("Booking not found.", "error");
    return;
  }
  if (booking.status !== "Checked-in") {
    showFlash("Only checked-in reservations can be edited.", "error");
    return;
  }
  if (extendBookingIdInput) extendBookingIdInput.value = String(booking.id);
  if (extendBookingLabelInput) {
    extendBookingLabelInput.value = `#${booking.id} - ${booking.guest_name} (${booking.room_type} ${booking.room_no})`;
  }
  if (extendCheckOutDateInput) {
    extendCheckOutDateInput.value = booking.check_out_date;
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function printGuestDocument(bookingId) {
  const booking = state.bookings.find((item) => item.id === bookingId);
  if (!booking) {
    showFlash("Booking not found for printing.", "error");
    return;
  }

  const payments = state.payments.filter((item) => item.booking_id === bookingId);
  const totalPaid = payments.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const paymentRows = payments.length
    ? payments
      .map(
        (item) => `
          <tr>
            <td>${escapeHtml(formatDateTime(item.created_at))}</td>
            <td>${escapeHtml(item.method)}</td>
            <td>${escapeHtml(item.addon)}</td>
            <td>$${Number(item.amount).toLocaleString("en-US")}</td>
          </tr>
        `
      )
      .join("")
    : `<tr><td colspan="4">No payments recorded</td></tr>`;

  const content = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <title>Guest Stay Document - #${booking.id}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 24px; color: #111827; }
        h1 { margin: 0 0 6px; font-size: 22px; }
        p { margin: 2px 0; }
        .section { margin-top: 18px; }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 18px; }
        .label { color: #4b5563; font-size: 12px; text-transform: uppercase; }
        .value { font-size: 15px; }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; }
        th, td { border: 1px solid #d1d5db; padding: 8px; font-size: 13px; text-align: left; }
        th { background: #f3f4f6; }
        .total { margin-top: 10px; font-size: 16px; font-weight: 700; text-align: right; }
      </style>
    </head>
    <body>
      <h1>World Class LLC</h1>
      <p>Guest Stay Document</p>
      <p>Printed On: ${escapeHtml(formatDateTime(new Date().toISOString()))}</p>
      <div class="section grid">
        <div><div class="label">Booking ID</div><div class="value">${booking.id}</div></div>
        <div><div class="label">Status</div><div class="value">${escapeHtml(booking.status)}</div></div>
        <div><div class="label">Guest Name</div><div class="value">${escapeHtml(booking.guest_name)}</div></div>
        <div><div class="label">Phone</div><div class="value">${escapeHtml(booking.guest_phone)}</div></div>
        <div><div class="label">Room</div><div class="value">${escapeHtml(booking.room_type)} (${escapeHtml(booking.room_no)})</div></div>
        <div><div class="label">Check-in</div><div class="value">${escapeHtml(formatDate(booking.check_in_date))}</div></div>
        <div><div class="label">Check-out</div><div class="value">${escapeHtml(formatDate(booking.check_out_date))}</div></div>
      </div>
      <div class="section">
        <div class="label">Payments</div>
        <table>
          <thead>
            <tr>
              <th>Date/Time</th>
              <th>Method</th>
              <th>Add-on</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>${paymentRows}</tbody>
        </table>
        <div class="total">Total Paid: $${totalPaid.toLocaleString("en-US")}</div>
      </div>
      <script>
        window.onload = function() {
          window.print();
        };
      </script>
    </body>
    </html>
  `;

  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    showFlash("Please allow pop-ups to print documents.", "error");
    return;
  }
  printWindow.document.open();
  printWindow.document.write(content);
  printWindow.document.close();
}

function renderPayments() {
  // Payments are now shown inside each booking row.
}

function toggleAccess() {
  const permissions = permissionMap[state.currentUser.role];
  bookingForm.querySelector("button").disabled = !permissions.canAddBooking;
  paymentForm.querySelector("button").disabled = !permissions.canPayment;
  if (checkInSelectedBtn) {
    checkInSelectedBtn.disabled = !permissions.canCheckOut;
  }

  if (!permissions.canAddBooking) {
    bookingForm.classList.add("disabled-form");
  } else {
    bookingForm.classList.remove("disabled-form");
  }

  if (!permissions.canPayment) {
    paymentForm.classList.add("disabled-form");
  } else {
    paymentForm.classList.remove("disabled-form");
  }

  if (staffPanel) {
    if (state.currentUser.role === "admin") {
      staffPanel.classList.remove("hidden");
    } else {
      staffPanel.classList.add("hidden");
    }
  }

  if (monthlyPanel) {
    if (state.currentUser.role === "admin" || state.currentUser.role === "manager") {
      monthlyPanel.classList.remove("hidden");
    } else {
      monthlyPanel.classList.add("hidden");
    }
  }
}

function showDashboard() {
  clearFlash();
  loginView.classList.add("hidden");
  dashboardView.classList.remove("hidden");
  dashboardTitle.textContent = `${permissionMap[state.currentUser.role].title} Dashboard`;
  welcomeText.textContent = `Welcome ${state.currentUser.username}. You are logged in as ${permissionMap[state.currentUser.role].title}.`;
  if (roleBadge) {
    roleBadge.textContent = permissionMap[state.currentUser.role].title;
  }
  toggleAccess();
  setActivePage(state.activePage);
  renderStats();
  renderBookings();
  renderPayments();
  renderMonthly();
  renderOperationsWidgets();
  renderDrilldown();
  renderReservationDetail();
}

function showLogin() {
  state.currentUser = null;
  state.bookingFilter = "all";
  state.activePage = "operations";
  state.selectedReservationId = null;
  loginView.classList.remove("hidden");
  dashboardView.classList.add("hidden");
  loginForm.reset();
  clearFlash();
}

async function fetchAllData() {
  const [bookings, payments, stats] = await Promise.all([
    api("/api/bookings"),
    api("/api/payments"),
    api("/api/stats")
  ]);
  state.bookings = bookings;
  state.payments = payments;
  state.stats = stats;
  if (state.currentUser.role === "admin" || state.currentUser.role === "manager") {
    const monthValue = monthInput?.value || getCurrentMonthValue();
    if (monthInput) monthInput.value = monthValue;
    state.monthly = await api(`/api/reports/monthly?month=${encodeURIComponent(monthValue)}`);
  }
  renderStats();
  renderBookings();
  renderPayments();
  renderMonthly();
  renderOperationsWidgets();
  renderDrilldown();
  renderReservationDetail();
}

function getCurrentMonthValue() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${now.getFullYear()}-${month}`;
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFlash();
  const role = document.getElementById("role").value.trim();
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();

  try {
    const user = await api("/api/login", {
      method: "POST",
      body: { role, username, password }
    });
    state.currentUser = user;
    showDashboard();
    await fetchAllData();
    showFlash("Login successful.", "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});

logoutBtn.addEventListener("click", async () => {
  try {
    await api("/api/logout", { method: "POST" });
  } catch (_ignored) {
  } finally {
    showLogin();
  }
});

bookingForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFlash();
  if (!permissionMap[state.currentUser.role].canAddBooking) return;

  const body = {
    guestName: `${document.getElementById("guestFirstName").value.trim()} ${document.getElementById("guestLastName").value.trim()}`.trim(),
    guestPhone: document.getElementById("guestPhone").value.trim(),
    roomType: document.getElementById("roomType").value,
    roomNo: document.getElementById("roomNo").value.trim(),
    checkInDate: document.getElementById("checkInDate").value,
    checkOutDate: document.getElementById("checkOutDate").value
  };

  try {
    const createdBooking = await api("/api/bookings", { method: "POST", body });
    bookingForm.reset();
    await fetchAllData();
    selectBookingForPayment(createdBooking.id);
    showFlash("Booking added successfully.", "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});

paymentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFlash();
  if (!permissionMap[state.currentUser.role].canPayment) return;
  const selectedBookingId = Number(selectedBookingIdInput?.value || 0);
  if (!selectedBookingId) {
    showFlash("Select a reservation from Live Bookings before recording payment.", "error");
    return;
  }

  const body = {
    bookingId: selectedBookingId,
    amount: Number(document.getElementById("paymentAmount").value),
    method: document.getElementById("paymentMethod").value,
    addon: document.getElementById("paymentAddon").value
  };

  try {
    await api("/api/payments", { method: "POST", body });
    const existingBookingLabel = selectedBookingLabelInput?.value || "";
    paymentForm.reset();
    if (selectedBookingIdInput) selectedBookingIdInput.value = String(selectedBookingId);
    if (selectedBookingLabelInput) selectedBookingLabelInput.value = existingBookingLabel;
    await fetchAllData();
    showFlash("Payment recorded successfully.", "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});

if (checkInSelectedBtn) {
  checkInSelectedBtn.addEventListener("click", async () => {
    clearFlash();
    const selectedBookingId = Number(selectedBookingIdInput?.value || 0);
    if (!selectedBookingId) {
      showFlash("Select a reservation first.", "error");
      return;
    }
    try {
      await api(`/api/bookings/${selectedBookingId}/checkin`, { method: "POST" });
      await fetchAllData();
      showFlash(`Reservation #${selectedBookingId} checked in.`, "success");
    } catch (error) {
      showFlash(error.message, "error");
    }
  });
}

if (extendStayForm) {
  extendStayForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearFlash();
    const bookingId = Number(extendBookingIdInput?.value || 0);
    const checkOutDate = extendCheckOutDateInput?.value || "";
    if (!bookingId) {
      showFlash("Select a checked-in reservation to edit.", "error");
      return;
    }
    if (!checkOutDate) {
      showFlash("Select a new check-out date.", "error");
      return;
    }
    try {
      await api(`/api/bookings/${bookingId}/extend`, {
        method: "POST",
        body: { checkOutDate }
      });
      await fetchAllData();
      showFlash(`Reservation #${bookingId} extended successfully.`, "success");
    } catch (error) {
      showFlash(error.message, "error");
    }
  });
}

if (staffForm) {
  staffForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearFlash();
    if (state.currentUser.role !== "admin") return;

    const body = {
      role: document.getElementById("staffRole").value,
      username: document.getElementById("staffUsername").value.trim(),
      password: document.getElementById("staffPassword").value
    };

    try {
      await api("/api/users", { method: "POST", body });
      staffForm.reset();
      showFlash("Staff account created successfully.", "success");
    } catch (error) {
      showFlash(error.message, "error");
    }
  });
}

if (archiveBtn) {
  archiveBtn.addEventListener("click", async () => {
    clearFlash();
    if (!state.currentUser || state.currentUser.role !== "admin") return;
    try {
      const result = await api("/api/admin/archive/run", { method: "POST" });
      if (result.archived) {
        showFlash(
          `Archive created: ${result.archiveFile} (${result.bookingsArchived} bookings, ${result.paymentsArchived} payments).`,
          "success"
        );
      } else {
        showFlash("No records older than 30 days to archive.", "success");
      }
      await fetchAllData();
    } catch (error) {
      showFlash(error.message, "error");
    }
  });
}

if (monthInput) {
  monthInput.addEventListener("change", async () => {
    if (!state.currentUser || (state.currentUser.role !== "admin" && state.currentUser.role !== "manager")) return;
    try {
      state.monthly = await api(`/api/reports/monthly?month=${encodeURIComponent(monthInput.value)}`);
      renderMonthly();
    } catch (error) {
      showFlash(error.message, "error");
    }
  });
}

if (newReservationBtn) {
  newReservationBtn.addEventListener("click", () => {
    const guestFirstName = document.getElementById("guestFirstName");
    if (guestFirstName) {
      guestFirstName.focus();
    }
    showFlash("Ready for new reservation.", "success");
  });
}

if (walkInBtn) {
  walkInBtn.addEventListener("click", () => {
    const today = new Date().toISOString().slice(0, 10);
    if (checkInDateInput) checkInDateInput.value = today;
    if (checkOutDateInput) checkOutDateInput.value = today;
    const guestFirstName = document.getElementById("guestFirstName");
    if (guestFirstName) guestFirstName.focus();
    showFlash("Walk-in mode set. Fill guest details and save booking.", "success");
  });
}

if (navOpsBtn) {
  navOpsBtn.addEventListener("click", () => {
    setActivePage("operations");
  });
}

if (navBookingsBtn) {
  navBookingsBtn.addEventListener("click", async () => {
    state.bookingFilter = "all";
    setActivePage("bookings");
    try {
      await fetchAllData();
    } catch (error) {
      showFlash(error.message, "error");
    }
  });
}

if (backToBookingsBtn) {
  backToBookingsBtn.addEventListener("click", () => {
    setActivePage("bookings");
  });
}

statsGrid.addEventListener("click", async (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const card = target.closest(".stat-card");
  if (!card) return;
  const filter = card.dataset.filter || "all";
  state.bookingFilter = filter;
  try {
    if (filter === "all") {
      setActivePage("bookings");
    } else {
      setActivePage("operations");
    }
    await fetchAllData();
  } catch (error) {
    showFlash(error.message, "error");
    renderStats();
    renderBookings();
  }
});

if (clearFilterBtn) {
  clearFilterBtn.addEventListener("click", async () => {
    state.bookingFilter = "all";
    setActivePage("bookings");
    try {
      await fetchAllData();
    } catch (error) {
      showFlash(error.message, "error");
      renderStats();
      renderBookings();
    }
  });
}

bookingTableBody.addEventListener("click", async (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const actionBtn = target.closest("button[data-id]");
  const row = target.closest("tr[data-id]");

  if (!actionBtn) {
    if (row && permissionMap[state.currentUser.role].canPayment) {
      const rowId = Number(row.dataset.id || 0);
      if (rowId) {
        selectBookingForPayment(rowId);
        showFlash(`Opened reservation #${rowId}.`, "success");
      }
    }
    return;
  }

  const id = Number(actionBtn.dataset.id);
  if (!id) return;

  try {
    if (actionBtn.classList.contains("open-btn")) {
      selectBookingForPayment(id);
      showFlash(`Opened reservation #${id}.`, "success");
      return;
    } else if (actionBtn.classList.contains("editstay-btn")) {
      if (!permissionMap[state.currentUser.role].canCheckOut) return;
      selectBookingForExtend(id);
      showFlash(`Selected booking #${id} for stay extension.`, "success");
      return;
    } else if (actionBtn.classList.contains("checkin-btn")) {
      if (!permissionMap[state.currentUser.role].canCheckOut) return;
      await api(`/api/bookings/${id}/checkin`, { method: "POST" });
      showFlash(`Booking #${id} checked in.`, "success");
    } else if (actionBtn.classList.contains("checkout-btn")) {
      if (!permissionMap[state.currentUser.role].canCheckOut) return;
      await api(`/api/bookings/${id}/checkout`, { method: "POST" });
      showFlash(`Booking #${id} checked out.`, "success");
    } else if (actionBtn.classList.contains("print-btn")) {
      printGuestDocument(id);
      return;
    } else {
      return;
    }
    await fetchAllData();
  } catch (error) {
    showFlash(error.message, "error");
  }
});

async function bootstrap() {
  try {
    const user = await api("/api/me");
    state.currentUser = user;
    showDashboard();
    await fetchAllData();
  } catch (_error) {
    showLogin();
  }
}

bootstrap();
