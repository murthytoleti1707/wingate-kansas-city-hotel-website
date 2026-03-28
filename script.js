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
  bank: {
    opened: false,
    closed: false,
    bankDate: "",
    openingAmount: 0,
    openedAt: null,
    closedAt: null,
    cashTotal: 0,
    cardTotal: 0,
    total: 0
  },
  roomRates: {
    month: "",
    defaults: {},
    overrides: []
  },
  roomStatuses: [],
  canceledBookings: [],
  hotels: [],
  bookingFilter: "all",
  bookingSearch: "",
  bookingRoomFilter: "",
  bookingRoomSort: "asc",
  housekeepingFilter: "",
  activePage: "operations",
  selectedReservationId: null,
  wizardMode: "reservation",
  wizardStep: 1,
  extensionEstimate: null,
  extensionPaymentPosted: false
};

const loginView = document.getElementById("loginView");
const dashboardView = document.getElementById("dashboardView");
const loginForm = document.getElementById("loginForm");
const bookingForm = document.getElementById("bookingForm");
const paymentForm = document.getElementById("paymentForm");
const extendStayForm = document.getElementById("extendStayForm");
const stayEditForm = document.getElementById("stayEditForm");
const roomEditForm = document.getElementById("roomEditForm");
const selectedBookingIdInput = document.getElementById("selectedBookingId");
const selectedBookingLabelInput = document.getElementById("selectedBookingLabel");
const extendBookingIdInput = document.getElementById("extendBookingId");
const extendBookingLabelInput = document.getElementById("extendBookingLabel");
const extendCheckOutDateInput = document.getElementById("extendCheckOutDate");
const bookingTableBody = document.getElementById("bookingTableBody");
const bookingSummary = document.getElementById("bookingSummary");
const bookingsPrintBtn = document.getElementById("bookingsPrintBtn");
const clearFilterBtn = document.getElementById("clearFilterBtn");
const bookingSearchInput = document.getElementById("bookingSearchInput");
const bookingRoomFilter = document.getElementById("bookingRoomFilter");
const bookingRoomSort = document.getElementById("bookingRoomSort");
const welcomeText = document.getElementById("welcomeText");
const heroHotelText = document.getElementById("heroHotelText");
const activeHotelText = document.getElementById("activeHotelText");
const dashboardTitle = document.getElementById("dashboardTitle");
const statsGrid = document.getElementById("statsGrid");
const availableRoomsCount = document.getElementById("availableRoomsCount");
const todayRateCards = document.getElementById("todayRateCards");
const revenueCards = document.getElementById("revenueCards");
const bankStatusText = document.getElementById("bankStatusText");
const openBankBtn = document.getElementById("openBankBtn");
const closeBankBtn = document.getElementById("closeBankBtn");
const printBankBtn = document.getElementById("printBankBtn");
const rateCalendarBtn = document.getElementById("rateCalendarBtn");
const rateCalendarModal = document.getElementById("rateCalendarModal");
const rateCalendarGrid = document.getElementById("rateCalendarGrid");
const closeRateCalendarBtn = document.getElementById("closeRateCalendarBtn");
const printMonthlyReportBtn = document.getElementById("printMonthlyReportBtn");
const roleBadge = document.getElementById("roleBadge");
const logoutBtn = document.getElementById("logoutBtn");
const adminHotelSelect = document.getElementById("adminHotelSelect");
const flashMessage = document.getElementById("flashMessage");
const loginFlash = document.getElementById("loginFlash");
const navOpsBtn = document.getElementById("navOpsBtn");
const navBookingsBtn = document.getElementById("navBookingsBtn");
const operationsPage = document.getElementById("operationsPage");
const bookingsPage = document.getElementById("bookingsPage");
const reservationPage = document.getElementById("reservationPage");
const wizardPage = document.getElementById("wizardPage");
const wizardStepOne = document.getElementById("wizardStepOne");
const wizardStepTwo = document.getElementById("wizardStepTwo");
const wizardModeHint = document.getElementById("wizardModeHint");
const wizardBookingSummary = document.getElementById("wizardBookingSummary");
const backFromWizardBtn = document.getElementById("backFromWizardBtn");
const backToBookingsBtn = document.getElementById("backToBookingsBtn");
const staffPanel = document.getElementById("staffPanel");
const hotelForm = document.getElementById("hotelForm");
const staffForm = document.getElementById("staffForm");
const adminPasswordForm = document.getElementById("adminPasswordForm");
const staffHotelSelect = document.getElementById("staffHotel");
const monthlyPanel = document.getElementById("monthlyPanel");
const monthlyGrid = document.getElementById("monthlyGrid");
const monthInput = document.getElementById("monthInput");
const ratesPanel = document.getElementById("ratesPanel");
const ratesMonthInput = document.getElementById("ratesMonthInput");
const ratesTableBody = document.getElementById("ratesTableBody");
const defaultRatesForm = document.getElementById("defaultRatesForm");
const overrideRateForm = document.getElementById("overrideRateForm");
const defaultRateKingSize = document.getElementById("defaultRateKingSize");
const defaultRateTwoBeds = document.getElementById("defaultRateTwoBeds");
const defaultRateHandicapped1 = document.getElementById("defaultRateHandicapped1");
const defaultRateHandicapped2 = document.getElementById("defaultRateHandicapped2");
const overrideRateDate = document.getElementById("overrideRateDate");
const overrideRateDateDisplay = document.getElementById("overrideRateDateDisplay");
const overrideRoomType = document.getElementById("overrideRoomType");
const overrideNightlyRate = document.getElementById("overrideNightlyRate");
const drilldownPanel = document.getElementById("drilldownPanel");
const drilldownTitle = document.getElementById("drilldownTitle");
const drilldownHint = document.getElementById("drilldownHint");
const drilldownTableBody = document.getElementById("drilldownTableBody");
const drilldownPrintBtn = document.getElementById("drilldownPrintBtn");
const arrivingCount = document.getElementById("arrivingCount");
const departingCount = document.getElementById("departingCount");
const stayoversCount = document.getElementById("stayoversCount");
const vacantCleanCount = document.getElementById("vacantCleanCount");
const vacantDirtyCount = document.getElementById("vacantDirtyCount");
const occupiedCleanCount = document.getElementById("occupiedCleanCount");
const occupiedDirtyCount = document.getElementById("occupiedDirtyCount");
const outOfOrderCount = document.getElementById("outOfOrderCount");
const dirtyRoomsList = document.getElementById("dirtyRoomsList");
const housekeepingPanel = document.getElementById("housekeepingPanel");
const housekeepingToggleBtn = document.getElementById("housekeepingToggleBtn");
const housekeepingTitle = document.getElementById("housekeepingTitle");
const housekeepingHint = document.getElementById("housekeepingHint");
const housekeepingClearBtn = document.getElementById("housekeepingClearBtn");
const newReservationBtn = document.getElementById("newReservationBtn");
const walkInBtn = document.getElementById("walkInBtn");
const checkInSelectedBtn = document.getElementById("checkInSelectedBtn");
const collectPaymentBtn = document.getElementById("collectPaymentBtn");
const paymentMethodHint = document.getElementById("paymentMethodHint");
const reservationDetailPanel = document.getElementById("reservationDetailPanel");
const reservationDetailHeader = document.getElementById("reservationDetailHeader");
const reservationStatusBadge = document.getElementById("reservationStatusBadge");
const reservationTopCancelBtn = document.getElementById("reservationTopCancelBtn");
const reservationTopCheckInBtn = document.getElementById("reservationTopCheckInBtn");
const reservationTopCheckOutBtn = document.getElementById("reservationTopCheckOutBtn");
const reservationTopPrintBtn = document.getElementById("reservationTopPrintBtn");
const reservationDetailMeta = document.getElementById("reservationDetailMeta");
const reservationReceiptSummary = document.getElementById("reservationReceiptSummary");
const reservationTaxesList = document.getElementById("reservationTaxesList");
const reservationPaymentList = document.getElementById("reservationPaymentList");
const reservationActionPanel = document.getElementById("reservationActionPanel");
const reservationActionHint = document.getElementById("reservationActionHint");
const reservationActionSummary = document.getElementById("reservationActionSummary");
const reservationActionForm = document.getElementById("reservationActionForm");
const reservationActionBookingLabel = document.getElementById("reservationActionBookingLabel");
const reservationActionAmount = document.getElementById("reservationActionAmount");
const reservationActionMethod = document.getElementById("reservationActionMethod");
const reservationActionAddon = document.getElementById("reservationActionAddon");
const reservationCollectPaymentBtn = document.getElementById("reservationCollectPaymentBtn");
const reservationCheckInBtn = document.getElementById("reservationCheckInBtn");
const reservationActionPaymentHint = document.getElementById("reservationActionPaymentHint");
const rateTableBody = document.getElementById("rateTableBody");
const guestProfileToggle = document.getElementById("guestProfileToggle");
const guestProfileName = document.getElementById("guestProfileName");
const stayInfoBox = document.getElementById("stayInfoBox");
const roomInfoBox = document.getElementById("roomInfoBox");
const editCheckInDate = document.getElementById("editCheckInDate");
const editCheckOutDate = document.getElementById("editCheckOutDate");
const editCheckInDateDisplay = document.getElementById("editCheckInDateDisplay");
const editCheckOutDateDisplay = document.getElementById("editCheckOutDateDisplay");
const editRoomType = document.getElementById("editRoomType");
const editRoomNo = document.getElementById("editRoomNo");
const roomNumberOptions = document.getElementById("roomNumberOptions");
const folioSummaryBox = document.getElementById("folioSummaryBox");
const folioDetailsPanel = document.getElementById("folioDetailsPanel");
const folioToggleBtn = document.getElementById("folioToggleBtn");
const folioPostChargeBtn = document.getElementById("folioPostChargeBtn");
const folioCollectPaymentBtn = document.getElementById("folioCollectPaymentBtn");
const folioChargeForm = document.getElementById("folioChargeForm");
const folioChargeDescription = document.getElementById("folioChargeDescription");
const folioChargeAmount = document.getElementById("folioChargeAmount");
const folioPaymentForm = document.getElementById("folioPaymentForm");
const folioPaymentAmount = document.getElementById("folioPaymentAmount");
const folioPaymentMethod = document.getElementById("folioPaymentMethod");
const folioPaymentAddon = document.getElementById("folioPaymentAddon");
const folioPaymentHint = document.getElementById("folioPaymentHint");
const reservationChargeList = document.getElementById("reservationChargeList");
const stayEditBtn = document.getElementById("stayEditBtn");
const roomEditBtn = document.getElementById("roomEditBtn");
const roomAssignBtn = document.getElementById("roomAssignBtn");
const checkInDateInput = document.getElementById("checkInDate");
const checkOutDateInput = document.getElementById("checkOutDate");
const checkInDateDisplay = document.getElementById("checkInDateDisplay");
const checkOutDateDisplay = document.getElementById("checkOutDateDisplay");
const extensionEstimateBox = document.getElementById("extensionEstimateBox");
const extensionEstimateTitle = document.getElementById("extensionEstimateTitle");
const extensionEstimateText = document.getElementById("extensionEstimateText");
const postExtensionPaymentBtn = document.getElementById("postExtensionPaymentBtn");
const extendPaymentMethodInput = document.getElementById("extendPaymentMethod");
const extendCheckOutDateDisplay = document.getElementById("extendCheckOutDateDisplay");

const APP_TIMEZONE = "America/Chicago";
const ROOM_TYPES = ["King Size", "Two Beds", "Handicapped 1", "Handicapped 2"];
const ROOM_NUMBERS = [
  ...Array.from({ length: 32 }, (_, index) => String(100 + index)),
  ...Array.from({ length: 32 }, (_, index) => String(150 + index)),
  ...Array.from({ length: 32 }, (_, index) => String(200 + index)),
  ...Array.from({ length: 32 }, (_, index) => String(250 + index)),
  ...Array.from({ length: 32 }, (_, index) => String(300 + index)),
  ...Array.from({ length: 32 }, (_, index) => String(350 + index))
];

function getTodayIso() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function formatDate(dateStr) {
  if (!dateStr) return "-";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    return `${parts[1]}/${parts[2]}/${parts[0]}`;
  }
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

function formatWeekday(dateStr) {
  if (!dateStr) return "-";
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString("en-US", {
    weekday: "long"
  });
}

function updateDateDisplay(input, output) {
  if (!input || !output) return;
  output.textContent = input.value ? formatDate(input.value) : "MM/DD/YYYY";
}

function syncAllDateDisplays() {
  updateDateDisplay(checkInDateInput, checkInDateDisplay);
  updateDateDisplay(checkOutDateInput, checkOutDateDisplay);
  updateDateDisplay(overrideRateDate, overrideRateDateDisplay);
  updateDateDisplay(editCheckInDate, editCheckInDateDisplay);
  updateDateDisplay(editCheckOutDate, editCheckOutDateDisplay);
  updateDateDisplay(extendCheckOutDateInput, extendCheckOutDateDisplay);
}

function syncDateMinimums() {
  if (checkInDateInput) checkInDateInput.min = "";
  if (checkOutDateInput) checkOutDateInput.min = checkInDateInput?.value || "";
  if (overrideRateDate) overrideRateDate.min = "";
  if (editCheckInDate && !editCheckInDate.disabled) editCheckInDate.min = "";
  if (editCheckOutDate) editCheckOutDate.min = editCheckInDate?.value || "";
  if (extendCheckOutDateInput) {
    const booking = getBookingById(extendBookingIdInput?.value);
    extendCheckOutDateInput.min = booking?.check_in_date || "";
  }
}

function toCurrency(value) {
  return `$${Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

function nightsBetween(checkIn, checkOut) {
  const start = new Date(`${checkIn}T00:00:00`);
  const end = new Date(`${checkOut}T00:00:00`);
  return Math.max(Math.round((end - start) / 86400000), 1);
}

function buildStayDates(checkIn, checkOut) {
  const days = [];
  const cursor = new Date(`${checkIn}T00:00:00`);
  const end = new Date(`${checkOut}T00:00:00`);
  while (cursor < end) {
    days.push(cursor.toISOString().slice(0, 10));
    cursor.setDate(cursor.getDate() + 1);
  }
  return days.length ? days : [checkIn];
}

function getBookingById(bookingId) {
  return [...state.bookings, ...state.canceledBookings].find((booking) => booking.id === Number(bookingId));
}

function getPaymentsForBooking(bookingId) {
  return state.payments
    .filter((payment) => payment.booking_id === Number(bookingId))
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

function getBookingPaymentSummary(bookingId) {
  const payments = getPaymentsForBooking(bookingId);
  const total = payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  return {
    total,
    count: payments.length,
    lastMethod: payments[0]?.method || "-"
  };
}

function getReservationStage(booking) {
  const today = getTodayIso();
  if (booking.status === "Canceled") {
    return { label: "Canceled", className: "status-out", canCheckIn: false, canCheckOut: false };
  }
  if (booking.status === "Checked-out") {
    return { label: "Checked-out", className: "status-out", canCheckIn: false, canCheckOut: false };
  }
  if (booking.status === "Checked-in" && booking.check_out_date === today && !booking.checked_out_at) {
    return { label: "Departing", className: "status-in", canCheckIn: false, canCheckOut: true };
  }
  if (booking.status === "Checked-in" && booking.check_in_date < today && !booking.checked_out_at) {
    return { label: "Stayover", className: "status-in", canCheckIn: false, canCheckOut: true };
  }
  if (booking.status === "Checked-in") {
    return { label: "In-House", className: "status-in", canCheckIn: false, canCheckOut: true };
  }
  if (booking.status === "Reserved" && booking.check_in_date === today) {
    return { label: "Arriving", className: "status-reserved", canCheckIn: true, canCheckOut: false };
  }
  return { label: "Reserved", className: "status-reserved", canCheckIn: false, canCheckOut: false };
}

function renderRoomNumberOptions() {
  if (!roomNumberOptions) return;
  roomNumberOptions.innerHTML = ROOM_NUMBERS.map((roomNo) => `<option value="${roomNo}"></option>`).join("");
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
  operationsPage?.classList.toggle("hidden", page !== "operations");
  bookingsPage?.classList.toggle("hidden", page !== "bookings");
  reservationPage?.classList.toggle("hidden", page !== "reservation");
  wizardPage?.classList.toggle("hidden", page !== "wizard");
  navOpsBtn?.classList.toggle("active-tab", page === "operations");
  navBookingsBtn?.classList.toggle("active-tab", page === "bookings");
}

function setWizardStep(step) {
  state.wizardStep = step;
  wizardStepOne?.classList.toggle("hidden", step !== 1);
  wizardStepTwo?.classList.toggle("hidden", step !== 2);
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
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }
  return data;
}

function renderStats() {
  if (!statsGrid) return;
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
    <article class="stat-card ${state.bookingFilter === "arrivals" ? "active-stat" : ""}" data-filter="arrivals">
      <p>Arrivals Today</p>
      <h4>${state.stats.arrivalsToday}</h4>
    </article>
    <article class="stat-card ${state.bookingFilter === "stayovers" ? "active-stat" : ""}" data-filter="stayovers">
      <p>Stayovers Today</p>
      <h4>${state.stats.stayoversToday}</h4>
    </article>
    <article class="stat-card ${state.bookingFilter === "departures" ? "active-stat" : ""}" data-filter="departures">
      <p>Departures Today</p>
      <h4>${state.stats.departuresToday}</h4>
    </article>
    <article class="stat-card">
      <p>Revenue (USD)</p>
      <h4>${toCurrency(state.stats.totalRevenue)}</h4>
    </article>
  `;
}

function renderMonthly() {
  if (!monthlyGrid) return;
  monthlyGrid.innerHTML = `
    <article class="stat-card"><p>Bookings Created</p><h4>${state.monthly.bookingsCreated}</h4></article>
    <article class="stat-card"><p>Check-ins (Month)</p><h4>${state.monthly.checkIns}</h4></article>
    <article class="stat-card"><p>Departures (Month)</p><h4>${state.monthly.departures}</h4></article>
    <article class="stat-card"><p>Payments Recorded</p><h4>${state.monthly.paymentsCount}</h4></article>
    <article class="stat-card"><p>Revenue (USD)</p><h4>${toCurrency(state.monthly.revenue)}</h4></article>
  `;
}

function getRateForDateAndRoom(dateValue, roomType) {
  const override = state.roomRates.overrides.find((rate) => rate.date === dateValue && rate.roomType === roomType);
  if (override) {
    return Number(override.nightlyRate || 0);
  }
  return Number(state.roomRates.defaults[roomType] || 0);
}

function getMonthRange(monthValue) {
  const [year, month] = monthValue.split("-").map(Number);
  const first = new Date(year, month - 1, 1);
  const last = new Date(year, month, 0);
  return {
    start: first.toISOString().slice(0, 10),
    end: last.toISOString().slice(0, 10)
  };
}

function renderTodayRates() {
  if (!todayRateCards) return;
  const today = getTodayIso();
  const roomTypes = ["King Size", "Two Beds", "Handicapped 1", "Handicapped 2"];
  todayRateCards.innerHTML = roomTypes.map((roomType) => `
    <div class="rate-chip">
      <span>${roomType}</span>
      <strong>${toCurrency(getRateForDateAndRoom(today, roomType))}</strong>
    </div>
  `).join("");
}

function renderRevenueCards() {
  if (!revenueCards) return;
  const today = getTodayIso();
  const todayRevenue = state.payments
    .filter((payment) => String(payment.created_at || "").slice(0, 10) === today)
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  revenueCards.innerHTML = `
    <article class="revenue-card" data-booking-filter="revenue-today">
      <span>Revenue Today</span>
      <strong>${toCurrency(todayRevenue)}</strong>
    </article>
    <article class="revenue-card">
      <span>Revenue This Month</span>
      <strong>${toCurrency(state.monthly.revenue || 0)}</strong>
    </article>
    <article class="revenue-card">
      <span>Reservations This Month</span>
      <strong>${state.monthly.bookingsCreated || 0}</strong>
    </article>
  `;
}

function renderBankPanel() {
  if (!bankStatusText) return;
  const bank = state.bank || {};
  if (!bank.opened) {
    bankStatusText.textContent = "Open bank to begin today's cash and card tracking.";
    openBankBtn?.classList.remove("hidden");
    closeBankBtn?.classList.add("hidden");
    printBankBtn?.classList.add("hidden");
    return;
  }

  const totalsText = `Cash: ${toCurrency(bank.cashTotal || 0)} | Card: ${toCurrency(bank.cardTotal || 0)} | Total: ${toCurrency(bank.total || 0)}`;
  if (bank.closed) {
    bankStatusText.textContent = `Bank closed for today. ${totalsText}`;
    openBankBtn?.classList.add("hidden");
    closeBankBtn?.classList.add("hidden");
    printBankBtn?.classList.remove("hidden");
    return;
  }

  bankStatusText.textContent = `Bank is open. ${totalsText}`;
  openBankBtn?.classList.add("hidden");
  closeBankBtn?.classList.remove("hidden");
  printBankBtn?.classList.remove("hidden");
}

function renderRateCalendar() {
  if (!rateCalendarGrid) return;
  const todayIso = getTodayIso();
  const monthValue = monthInput?.value || getCurrentMonthValue();
  const roomTypes = ["King Size", "Two Beds", "Handicapped 1", "Handicapped 2"];
  const [year, month] = monthValue.split("-").map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  const dates = Array.from({ length: daysInMonth }, (_, index) => {
    const next = new Date(year, month - 1, index + 1);
    return next.toISOString().slice(0, 10);
  });

  rateCalendarGrid.innerHTML = dates.map((dateValue) => {
    const isToday = dateValue === todayIso;
    return `
      <section class="calendar-day ${isToday ? "calendar-day-today" : ""}">
        <div class="calendar-day-head">
          <strong>${formatWeekday(dateValue)}</strong>
          <span>${formatDate(dateValue)}</span>
        </div>
        <div class="calendar-day-prices">
          ${roomTypes.map((roomType) => `
            <div class="calendar-price-row">
              <span>${roomType}</span>
              <strong>${toCurrency(getRateForDateAndRoom(dateValue, roomType))}</strong>
            </div>
          `).join("")}
        </div>
      </section>
    `;
  }).join("");
}

function openRateCalendar() {
  renderRateCalendar();
  rateCalendarModal?.classList.remove("hidden");
}

function closeRateCalendar() {
  rateCalendarModal?.classList.add("hidden");
}

function printMonthlyReport() {
  const hotelName = state.currentUser?.hotelName || "Wingate Kansas City";
  const monthValue = monthInput?.value || getCurrentMonthValue();
  const monthLabel = new Date(`${monthValue}-01T00:00:00`).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric"
  });
  const { start, end } = getMonthRange(monthValue);
  const monthBookings = state.bookings.filter((booking) => booking.check_in_date >= start && booking.check_in_date <= end);
  const today = getTodayIso();

  const bookingRows = monthBookings.length
    ? monthBookings.map((booking) => `
      <tr>
        <td>#${booking.id}</td>
        <td>${booking.guest_name}</td>
        <td>${booking.room_no}</td>
        <td>${formatDate(booking.check_in_date)}</td>
        <td>${formatDate(booking.check_out_date)}</td>
        <td>${booking.status}</td>
        <td>${toCurrency(Number(booking.room_total || 0) + Number(booking.charge_total || 0))}</td>
        <td>${toCurrency(booking.estimated_balance)}</td>
      </tr>
    `).join("")
    : '<tr><td colspan="8">No reservations for this month.</td></tr>';

  const monthPayments = state.payments.filter((payment) => {
    const paymentDate = String(payment.created_at || "").slice(0, 10);
    return paymentDate >= start && paymentDate <= end;
  });

  const paymentRows = monthPayments.length
    ? monthPayments.map((payment) => {
      const booking = getBookingById(payment.booking_id) || state.canceledBookings.find((item) => item.id === payment.booking_id);
      return `
        <tr>
          <td>#${payment.booking_id}</td>
          <td>${booking?.guest_name || "-"}</td>
          <td>${booking?.room_no || "-"}</td>
          <td>${payment.method}</td>
          <td>${payment.addon || "None"}</td>
          <td>${toCurrency(payment.amount)}</td>
          <td>${formatDateTime(payment.created_at)}</td>
        </tr>
      `;
    }).join("")
    : '<tr><td colspan="7">No payments recorded for this month.</td></tr>';

  const monthCharges = monthBookings.flatMap((booking) =>
    (booking.charges || [])
      .filter((charge) => {
        const chargeDate = String(charge.created_at || "").slice(0, 10);
        return chargeDate >= start && chargeDate <= end;
      })
      .map((charge) => ({
        bookingId: booking.id,
        guestName: booking.guest_name,
        roomNo: booking.room_no,
        description: charge.description,
        amount: charge.amount,
        createdAt: charge.created_at
      }))
  );

  const chargeRows = monthCharges.length
    ? monthCharges.map((charge) => `
      <tr>
        <td>#${charge.bookingId}</td>
        <td>${charge.guestName}</td>
        <td>${charge.roomNo}</td>
        <td>${charge.description}</td>
        <td>${toCurrency(charge.amount)}</td>
        <td>${formatDateTime(charge.createdAt)}</td>
      </tr>
    `).join("")
    : '<tr><td colspan="6">No manual charges recorded for this month.</td></tr>';

  const content = `
    <!DOCTYPE html>
    <html lang="en-US">
    <head>
      <meta charset="UTF-8" />
      <title>${hotelName} Monthly Report - ${monthLabel}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 24px; color: #111827; }
        h1, h2 { margin: 0 0 12px; }
        .meta, .summary-grid { margin-bottom: 18px; }
        .summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
        .summary-card { border: 1px solid #d1d5db; border-radius: 10px; padding: 12px; }
        .summary-card span { display: block; color: #6b7280; font-size: 13px; margin-bottom: 6px; }
        .summary-card strong { font-size: 20px; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th, td { border: 1px solid #d1d5db; padding: 8px; text-align: left; font-size: 13px; }
        th { background: #f3f4f6; }
      </style>
    </head>
    <body>
      <h1>${hotelName}</h1>
      <div class="meta">
        <p><strong>Monthly Report:</strong> ${monthLabel}</p>
        <p><strong>Printed On:</strong> ${formatDateTime(new Date().toISOString())}</p>
        <p><strong>Today:</strong> ${formatDate(today)}</p>
      </div>
      <div class="summary-grid">
        <div class="summary-card"><span>Reservations Created</span><strong>${state.monthly.bookingsCreated || 0}</strong></div>
        <div class="summary-card"><span>Revenue</span><strong>${toCurrency(state.monthly.revenue || 0)}</strong></div>
        <div class="summary-card"><span>Payments Recorded</span><strong>${state.monthly.paymentsCount || 0}</strong></div>
        <div class="summary-card"><span>Check-ins</span><strong>${state.monthly.checkIns || 0}</strong></div>
        <div class="summary-card"><span>Departures</span><strong>${state.monthly.departures || 0}</strong></div>
        <div class="summary-card"><span>Balance Left</span><strong>${toCurrency(monthBookings.reduce((sum, booking) => sum + Number(booking.estimated_balance || 0), 0))}</strong></div>
      </div>
      <h2>Reservations This Month</h2>
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Guest</th>
            <th>Room No.</th>
            <th>Check-in</th>
            <th>Check-out</th>
            <th>Status</th>
            <th>Room Total</th>
            <th>Balance Left</th>
          </tr>
        </thead>
        <tbody>${bookingRows}</tbody>
      </table>
      <h2>Payments This Month</h2>
      <table>
        <thead>
          <tr>
            <th>Booking</th>
            <th>Guest</th>
            <th>Room No.</th>
            <th>Method</th>
            <th>Add-on</th>
            <th>Amount</th>
            <th>Posted At</th>
          </tr>
        </thead>
        <tbody>${paymentRows}</tbody>
      </table>
      <h2>Manual Charges This Month</h2>
      <table>
        <thead>
          <tr>
            <th>Booking</th>
            <th>Guest</th>
            <th>Room No.</th>
            <th>Description</th>
            <th>Amount</th>
            <th>Posted At</th>
          </tr>
        </thead>
        <tbody>${chargeRows}</tbody>
      </table>
      <script>window.onload = function(){ window.print(); };</script>
    </body>
    </html>
  `;

  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    showFlash("Please allow pop-ups to print the monthly report.", "error");
    return;
  }
  printWindow.document.open();
  printWindow.document.write(content);
  printWindow.document.close();
}

function printBankSummary() {
  if (!state.bank?.opened) {
    showFlash("Open bank first.", "error");
    return;
  }
  const hotelName = state.currentUser?.hotelName || "Wingate Kansas City";
  const content = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <title>Bank Summary</title>
      <style>
        body { font-family: Georgia, serif; padding: 24px; color: #2b2218; }
        h1, h2 { margin: 0 0 8px; }
        p { margin: 0 0 10px; }
        .summary { margin: 18px 0; display: grid; gap: 10px; }
        .summary div { border: 1px solid #d8c6aa; border-radius: 10px; padding: 10px 12px; }
      </style>
    </head>
    <body>
      <h1>${hotelName}</h1>
      <h2>Bank Summary - ${formatDate(state.bank.bankDate)}</h2>
      <p><strong>Status:</strong> ${state.bank.closed ? "Closed" : "Open"}</p>
      <div class="summary">
        <div><strong>Opening Amount:</strong> ${toCurrency(state.bank.openingAmount || 0)}</div>
        <div><strong>Cash Payments:</strong> ${toCurrency(state.bank.cashTotal || 0)}</div>
        <div><strong>Card Payments:</strong> ${toCurrency(state.bank.cardTotal || 0)}</div>
        <div><strong>Total Revenue:</strong> ${toCurrency(state.bank.total || 0)}</div>
      </div>
      <script>window.onload = function(){ window.print(); };</script>
    </body>
    </html>
  `;

  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    showFlash("Please allow pop-ups to print the bank summary.", "error");
    return;
  }
  printWindow.document.open();
  printWindow.document.write(content);
  printWindow.document.close();
}

async function loadRoomRates(monthValue) {
  const result = await api(`/api/rates?month=${encodeURIComponent(monthValue)}`);
  state.roomRates.month = result.month;
  state.roomRates.defaults = {};
  state.roomRates.overrides = result.rates.map((rate) => ({
    date: rate.rate_date,
    roomType: rate.room_type,
    nightlyRate: Number(rate.nightly_rate || 0)
  }));
  for (const item of result.defaults || []) {
    state.roomRates.defaults[item.room_type] = Number(item.nightly_rate || 0);
  }
  renderRatesEditor();
}

function renderRatesEditor() {
  if (!ratesTableBody) return;
  defaultRateKingSize.value = state.roomRates.defaults["King Size"] ?? "";
  defaultRateTwoBeds.value = state.roomRates.defaults["Two Beds"] ?? "";
  defaultRateHandicapped1.value = state.roomRates.defaults["Handicapped 1"] ?? "";
  defaultRateHandicapped2.value = state.roomRates.defaults["Handicapped 2"] ?? "";

  const rows = state.roomRates.overrides
    .sort((a, b) => (a.date === b.date ? a.roomType.localeCompare(b.roomType) : a.date.localeCompare(b.date)));

  if (!rows.length) {
    ratesTableBody.innerHTML = '<tr><td colspan="3" class="empty">No special date overrides for this month.</td></tr>';
    return;
  }

  ratesTableBody.innerHTML = rows.map((rate) => `
    <tr>
      <td>${formatDate(rate.date)}</td>
      <td>${rate.roomType}</td>
      <td>${toCurrency(rate.nightlyRate)}</td>
    </tr>
  `).join("");
}

function getRoomRate(dateValue, roomType) {
  if (!dateValue || !roomType) return 0;
  const override = state.roomRates.overrides.find((rate) => rate.date === dateValue && rate.roomType === roomType);
  if (override) return Number(override.nightlyRate || 0);
  return Number(state.roomRates.defaults[roomType] || 0);
}

function autofillNightlyRate() {
  const roomType = document.getElementById("roomType")?.value;
  const checkInDate = document.getElementById("checkInDate")?.value;
  const nightlyRateInput = document.getElementById("nightlyRate");
  if (!nightlyRateInput || !roomType || !checkInDate) return;

  const selectedMonth = checkInDate.slice(0, 7);
  const applyKnownRate = () => {
    const rate = getRoomRate(checkInDate, roomType);
    if (rate > 0) {
      nightlyRateInput.value = String(rate);
    }
  };

  if (selectedMonth && state.roomRates.month !== selectedMonth) {
    loadRoomRates(selectedMonth)
      .then(applyKnownRate)
      .catch(() => {});
    return;
  }

  applyKnownRate();
}

async function loadHotels() {
  if (state.currentUser?.role !== "admin") return;
  state.hotels = await api("/api/hotels");
  renderHotelOptions();
}

function renderHotelOptions() {
  if (state.currentUser?.role !== "admin") return;
  const options = state.hotels.map((hotel) => `
    <option value="${hotel.id}" ${Number(state.currentUser.hotelId) === Number(hotel.id) ? "selected" : ""}>${hotel.name}</option>
  `).join("");
  if (adminHotelSelect) {
    adminHotelSelect.innerHTML = options;
  }
  if (staffHotelSelect) {
    staffHotelSelect.innerHTML = `<option value="">Select hotel</option>${options}`;
  }
}

function updateHotelBranding() {
  const hotelName = state.currentUser?.hotelName || "Wingate Kansas City";
  if (heroHotelText) {
    heroHotelText.textContent = `Elegant hotel control panel for ${hotelName} check-in, check-out, billing and daily operations.`;
  }
  if (activeHotelText) {
    activeHotelText.textContent = hotelName;
  }
}

function renderOperationsWidgets() {
  arrivingCount.textContent = String(state.stats.arrivalsToday || 0);
  departingCount.textContent = String(state.stats.departuresToday || 0);
  stayoversCount.textContent = String(state.stats.stayoversToday || 0);
  vacantCleanCount.textContent = String(state.stats.vacantClean || 0);
  vacantDirtyCount.textContent = String(state.stats.vacantDirty || 0);
  occupiedCleanCount.textContent = String(state.stats.occupiedClean || 0);
  occupiedDirtyCount.textContent = String(state.stats.occupiedDirty || 0);
  if (outOfOrderCount) {
    outOfOrderCount.textContent = String(state.stats.outOfOrder || 0);
  }
  if (availableRoomsCount) {
    availableRoomsCount.textContent = String(state.stats.availableRooms || 0);
  }
  renderDirtyRooms();
  renderTodayRates();
  renderRevenueCards();
}

function renderDirtyRooms() {
  if (!dirtyRoomsList) return;
  if (!state.roomStatuses.length) {
    dirtyRoomsList.innerHTML = '<p class="muted">No room status data right now.</p>';
    return;
  }

  const visibleRooms = state.housekeepingFilter
    ? state.roomStatuses.filter((room) => room.status === state.housekeepingFilter)
    : state.roomStatuses;

  if (housekeepingTitle) {
    housekeepingTitle.textContent = state.housekeepingFilter ? `${state.housekeepingFilter} Rooms` : "Housekeeping List";
  }
  if (housekeepingHint) {
    housekeepingHint.textContent = state.housekeepingFilter
      ? `Showing only ${state.housekeepingFilter.toLowerCase()} rooms. Update any room from this list.`
      : "Select any room number and update it to clean or dirty.";
  }
  housekeepingClearBtn?.classList.toggle("hidden", !state.housekeepingFilter);

  if (!visibleRooms.length) {
    dirtyRoomsList.innerHTML = '<p class="muted">No rooms match this status right now.</p>';
    return;
  }

  dirtyRoomsList.innerHTML = visibleRooms.map((room) => `
    <div class="dirty-room-row">
      <div class="dirty-room-meta">
        <strong>Room ${room.room_no}</strong>
        <span>${room.status}</span>
      </div>
      <div class="housekeeping-actions">
        <select class="room-status-select" data-room-no="${room.room_no}">
          <option value="Vacant Clean" ${room.status === "Vacant Clean" ? "selected" : ""}>Vacant Clean</option>
          <option value="Vacant Dirty" ${room.status === "Vacant Dirty" ? "selected" : ""}>Vacant Dirty</option>
          <option value="Occupied Clean" ${room.status === "Occupied Clean" ? "selected" : ""}>Occupied Clean</option>
          <option value="Occupied Dirty" ${room.status === "Occupied Dirty" ? "selected" : ""}>Occupied Dirty</option>
          <option value="Out of Order" ${room.status === "Out of Order" ? "selected" : ""}>Out of Order</option>
        </select>
        <button type="button" class="btn btn-secondary btn-small room-status-save-btn" data-room-no="${room.room_no}">Update</button>
      </div>
    </div>
  `).join("");
}

function getFilteredBookings() {
  const today = getTodayIso();
  switch (state.bookingFilter) {
    case "checked-in":
      return state.bookings.filter((b) => b.status === "Checked-in");
    case "checked-out":
      return state.bookings.filter((b) => b.status === "Checked-out");
    case "arrivals":
      return state.bookings.filter((b) => b.check_in_date === today && b.status === "Reserved");
    case "stayovers":
      return state.bookings.filter(
        (b) => b.status === "Checked-in" && b.check_in_date <= today && b.check_out_date > today && !b.checked_out_at
      );
    case "departures":
      return state.bookings.filter(
        (b) => b.status === "Checked-in" && b.check_out_date === today && !b.checked_out_at
      );
    case "cancellations":
      return state.canceledBookings;
    case "revenue-today": {
      const bookingIds = new Set(
        state.payments
          .filter((payment) => String(payment.created_at || "").slice(0, 10) === today)
          .map((payment) => Number(payment.booking_id))
      );
      return state.bookings.filter((booking) => bookingIds.has(Number(booking.id)));
    }
    default:
      return state.bookings;
  }
}

function normalizeRoomNumber(roomNo) {
  const numeric = Number.parseInt(String(roomNo || "").replace(/\D/g, ""), 10);
  return Number.isNaN(numeric) ? Number.MAX_SAFE_INTEGER : numeric;
}

function getVisibleBookings() {
  const search = state.bookingSearch.trim().toLowerCase();
  const roomFilter = state.bookingRoomFilter;
  const sortDirection = state.bookingRoomSort === "desc" ? -1 : 1;

  return getFilteredBookings()
    .filter((booking) => {
      if (roomFilter && booking.room_no !== roomFilter) return false;
      if (!search) return true;

      const searchableText = [
        booking.id,
        booking.guest_name,
        booking.room_no,
        booking.room_type,
        booking.guest_phone,
        booking.document_id_number,
        booking.market_source
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(search);
    })
    .sort((left, right) => {
      const roomCompare = normalizeRoomNumber(left.room_no) - normalizeRoomNumber(right.room_no);
      if (roomCompare !== 0) return roomCompare * sortDirection;
      return (left.id - right.id) * sortDirection;
    });
}

function renderBookingRoomFilterOptions() {
  if (!bookingRoomFilter) return;
  const roomNumbers = Array.from(new Set([
    ...ROOM_NUMBERS,
    ...state.bookings.map((booking) => booking.room_no),
    ...state.canceledBookings.map((booking) => booking.room_no)
  ].filter(Boolean))).sort((left, right) => normalizeRoomNumber(left) - normalizeRoomNumber(right));

  bookingRoomFilter.innerHTML = `
    <option value="">All rooms</option>
    ${roomNumbers.map((roomNo) => `<option value="${roomNo}">${roomNo}</option>`).join("")}
  `;
  bookingRoomFilter.value = state.bookingRoomFilter;
}

function renderDrilldown() {
  if (!drilldownPanel || !drilldownTableBody) return;
  if (state.bookingFilter === "all") {
    drilldownPanel.classList.add("hidden");
    drilldownPrintBtn?.classList.add("hidden");
    return;
  }
  const rows = getVisibleBookings();
  const labels = {
    "checked-in": ["Checked-in Rooms", "Guests currently in-house."],
    "checked-out": ["Checked-out Rooms", "Completed departures."],
    arrivals: ["Arrivals Today", "Reservations scheduled to arrive today."],
    stayovers: ["Stayovers Today", "Guests who are currently in-house and not due to check out today."],
    departures: ["Departures Today", "Guests who are due to check out today."],
    cancellations: ["Canceled Reservations", "Reservations that were canceled and removed from active bookings."],
    "revenue-today": ["Revenue Today", "Reservations with payments posted today."]
  };
  const [title, hint] = labels[state.bookingFilter] || ["Detail View", "Bookings matching the selected tile."];
  drilldownPanel.classList.remove("hidden");
  drilldownTitle.textContent = title;
  drilldownHint.textContent = hint;
  drilldownPrintBtn?.classList.toggle("hidden", !["arrivals", "departures", "stayovers"].includes(state.bookingFilter));

  if (!rows.length) {
    drilldownTableBody.innerHTML = '<tr><td colspan="6" class="empty">No records found.</td></tr>';
    return;
  }
  drilldownTableBody.innerHTML = rows.map((b) => `
    <tr>
      <td>${b.id}</td>
      <td>${b.guest_name}</td>
      <td>${b.room_type} (${b.room_no})</td>
      <td>${formatDate(b.check_in_date)}</td>
      <td>${formatDate(b.check_out_date)}</td>
      <td>${b.status}</td>
    </tr>
  `).join("");
}

function printCurrentReservationList() {
  if (!["arrivals", "departures", "stayovers", "revenue-today"].includes(state.bookingFilter)) {
    showFlash("Open Arriving, Departing, Stayovers, or Revenue Today first.", "error");
    return;
  }

  const hotelName = state.currentUser?.hotelName || "Wingate Kansas City";
  const rows = getVisibleBookings();
  const isRevenueToday = state.bookingFilter === "revenue-today";
  const today = getTodayIso();
  const todayPayments = state.payments.filter((payment) => String(payment.created_at || "").slice(0, 10) === today);
  const cashTotal = todayPayments
    .filter((payment) => payment.method === "Cash")
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const cardTotal = todayPayments
    .filter((payment) => payment.method === "Card")
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const totalRevenue = todayPayments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const titles = {
    arrivals: "Arriving List",
    departures: "Departing List",
    stayovers: "Stayovers List",
    "revenue-today": "Revenue Today"
  };
  const title = titles[state.bookingFilter] || "Reservation List";
  const tableRows = rows.length
    ? rows.map((booking) => {
      const bookingPayments = todayPayments.filter((payment) => Number(payment.booking_id) === Number(booking.id));
      const bookingRevenue = bookingPayments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
      const paymentMethods = bookingPayments.length
        ? Array.from(new Set(bookingPayments.map((payment) => payment.method))).join(", ")
        : "-";

      return isRevenueToday ? `
      <tr>
        <td>#${booking.id}</td>
        <td>${booking.guest_name}</td>
        <td>${booking.room_no}</td>
        <td>${paymentMethods}</td>
        <td>${toCurrency(bookingRevenue)}</td>
      </tr>
    ` : `
      <tr>
        <td>#${booking.id}</td>
        <td>${booking.guest_name}</td>
        <td>${booking.room_type} (${booking.room_no})</td>
        <td>${formatDate(booking.check_in_date)}</td>
        <td>${formatDate(booking.check_out_date)}</td>
        <td>${booking.status}</td>
      </tr>
    `;
    }).join("")
    : isRevenueToday
      ? '<tr><td colspan="5">No revenue recorded today.</td></tr>'
      : '<tr><td colspan="6">No reservations found.</td></tr>';

  const summaryBlock = isRevenueToday
    ? `
      <p><strong>Printed On:</strong> ${formatDateTime(new Date().toISOString())}</p>
      <p><strong>Total Reservations:</strong> ${rows.length}</p>
      <p><strong>Cash Revenue:</strong> ${toCurrency(cashTotal)}</p>
      <p><strong>Card Revenue:</strong> ${toCurrency(cardTotal)}</p>
      <p><strong>Total Revenue Today:</strong> ${toCurrency(totalRevenue)}</p>
    `
    : `
      <p><strong>Printed On:</strong> ${formatDateTime(new Date().toISOString())}</p>
      <p><strong>Total Reservations:</strong> ${rows.length}</p>
    `;

  const tableHeader = isRevenueToday
    ? `
          <tr>
            <th>ID</th>
            <th>Guest</th>
            <th>Room No.</th>
            <th>Payment Method</th>
            <th>Revenue</th>
          </tr>
      `
    : `
          <tr>
            <th>ID</th>
            <th>Guest</th>
            <th>Room</th>
            <th>Check-in</th>
            <th>Check-out</th>
            <th>Status</th>
          </tr>
      `;

  const content = `
    <!DOCTYPE html>
    <html lang="en-US">
    <head>
      <meta charset="UTF-8" />
      <title>${hotelName} - ${title}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 24px; color: #111827; }
        h1, h2 { margin: 0 0 8px; }
        p { margin: 4px 0; }
        table { width: 100%; border-collapse: collapse; margin-top: 14px; }
        th, td { border: 1px solid #d1d5db; padding: 8px; text-align: left; font-size: 13px; }
        th { background: #f3f4f6; }
      </style>
    </head>
    <body>
      <h1>${hotelName}</h1>
      <h2>${title}</h2>
      ${summaryBlock}
      <table>
        <thead>
          ${tableHeader}
        </thead>
        <tbody>${tableRows}</tbody>
      </table>
      <script>window.onload = function(){ window.print(); };</script>
    </body>
    </html>
  `;

  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    showFlash("Please allow pop-ups to print lists.", "error");
    return;
  }
  printWindow.document.open();
  printWindow.document.write(content);
  printWindow.document.close();
}

function renderBookings() {
  renderBookingRoomFilterOptions();
  const filteredBookings = getVisibleBookings();
  bookingsPrintBtn?.classList.toggle("hidden", !["arrivals", "departures", "stayovers", "revenue-today"].includes(state.bookingFilter));
  if (!filteredBookings.length) {
    bookingTableBody.innerHTML = '<tr><td colspan="10" class="empty">No bookings found.</td></tr>';
    const searchSuffix = state.bookingSearch || state.bookingRoomFilter ? " for the current search/filter." : ".";
    bookingSummary.textContent = state.bookingFilter === "cancellations"
      ? `No canceled reservations found${searchSuffix}`
      : `No bookings found${searchSuffix}`;
    clearFilterBtn.classList.toggle("hidden", state.bookingFilter === "all");
    return;
  }

  bookingTableBody.innerHTML = filteredBookings.map((booking) => {
    const statusClass = booking.status === "Checked-in"
      ? "status-in"
      : booking.status === "Checked-out"
        ? "status-out"
        : booking.status === "Canceled"
          ? "status-out"
          : "status-reserved";
    const paymentSummary = getBookingPaymentSummary(booking.id);
    const actions = [];
    actions.push(`<button class="btn btn-small btn-secondary open-btn" data-id="${booking.id}">Open</button>`);
    if (booking.status === "Reserved") {
      actions.push(`<button class="btn btn-small checkin-btn" data-id="${booking.id}">Check In</button>`);
    }
    if (booking.status === "Checked-in") {
      actions.push(`<button class="btn btn-small checkout-btn" data-id="${booking.id}">Check Out</button>`);
    }

    return `
      <tr>
        <td>${booking.id}</td>
        <td>${booking.guest_name}</td>
        <td>${booking.room_type} (${booking.room_no})</td>
        <td>${booking.occupant_count}</td>
        <td>${toCurrency(booking.nightly_rate)}</td>
        <td>${formatDate(booking.check_in_date)}</td>
        <td>${formatDate(booking.check_out_date)}</td>
        <td><span class="status-badge ${statusClass}">${booking.status}</span></td>
        <td>
          <div class="payment-merged">
            <strong>${toCurrency(paymentSummary.total)}</strong>
            <span>Balance: ${toCurrency(booking.estimated_balance)}</span>
            <span>${paymentSummary.count} payment(s)</span>
          </div>
        </td>
        <td><div class="actions">${actions.join("")}</div></td>
      </tr>
    `;
  }).join("");

  bookingSummary.textContent = state.bookingFilter === "cancellations"
    ? `Showing ${filteredBookings.length} canceled reservation(s).`
    : state.bookingFilter === "revenue-today"
      ? `Showing ${filteredBookings.length} reservation(s) with revenue posted today.`
      : `Showing ${filteredBookings.length} booking(s).`;
  clearFilterBtn.classList.toggle("hidden", state.bookingFilter === "all");
}

function setReservationSelection(booking) {
  state.selectedReservationId = booking.id;
  selectedBookingIdInput.value = String(booking.id);
  selectedBookingLabelInput.value = `#${booking.id} - ${booking.guest_name} (${booking.room_type} ${booking.room_no})`;
  extendBookingIdInput.value = String(booking.id);
  extendBookingLabelInput.value = `#${booking.id} - ${booking.guest_name} (${booking.room_type} ${booking.room_no})`;
}

function renderWizardSummary() {
  const booking = getBookingById(state.selectedReservationId);
  if (!booking || !wizardBookingSummary) return;
  wizardBookingSummary.innerHTML = `
    <p><strong>Reservation:</strong> #${booking.id} - ${booking.guest_name}</p>
    <p><strong>Stay:</strong> ${formatDate(booking.check_in_date)} to ${formatDate(booking.check_out_date)}</p>
    <p><strong>Room:</strong> ${booking.room_type} (${booking.room_no})</p>
    <p><strong>Occupants:</strong> ${booking.occupant_count}</p>
    <p><strong>Room Total:</strong> ${toCurrency(booking.room_total)}</p>
    <p><strong>Current Balance:</strong> ${toCurrency(booking.estimated_balance)}</p>
  `;
}

function renderReservationDetail() {
  const booking = getBookingById(state.selectedReservationId);
  if (!booking) {
    reservationDetailPanel.classList.add("hidden");
    return;
  }

  reservationDetailPanel.classList.remove("hidden");
  reservationDetailHeader.textContent = `Reservation #${booking.id} - ${booking.guest_name}`;
  if (guestProfileName) {
    guestProfileName.textContent = booking.guest_name;
  }
  reservationDetailMeta.innerHTML = `
    <p><strong>Phone:</strong> ${booking.guest_phone}</p>
    <p><strong>Guest Name:</strong> ${booking.guest_name}</p>
    <p><strong>Address:</strong> ${booking.guest_address || "-"}</p>
    <p><strong>Document ID:</strong> ${booking.document_id_type ? `${booking.document_id_type}${booking.document_id_number ? ` - ${booking.document_id_number}` : ""}` : (booking.document_id_number || "-")}</p>
    <p><strong>Market Source:</strong> ${booking.market_source || "-"}</p>
    <p><strong>Occupants:</strong> ${booking.occupant_count}</p>
    <p><strong>Status:</strong> ${booking.status}</p>
    <p><strong>Hotel:</strong> ${state.currentUser?.hotelName || "Wingate Kansas City"}</p>
  `;

  const paymentSummary = getBookingPaymentSummary(booking.id);
  const reservationStage = getReservationStage(booking);
  if (reservationStatusBadge) {
    reservationStatusBadge.textContent = reservationStage.label;
    reservationStatusBadge.className = `status-badge ${reservationStage.className}`;
  }
  reservationTopCancelBtn?.classList.toggle("hidden", booking.status !== "Reserved");
  reservationTopCheckInBtn?.classList.toggle("hidden", !reservationStage.canCheckIn);
  reservationTopCheckOutBtn?.classList.toggle("hidden", !reservationStage.canCheckOut);
  reservationTopPrintBtn?.classList.remove("hidden");
  reservationReceiptSummary.innerHTML = `
    <div class="info-card"><strong>Room Total</strong><span>${toCurrency(booking.room_total)}</span></div>
    <div class="info-card"><strong>Manual Charges</strong><span>${toCurrency(booking.charge_total || 0)}</span></div>
    <div class="info-card"><strong>Taxes</strong><span>${toCurrency(booking.tax_total)}</span></div>
    <div class="info-card"><strong>Reservation Total</strong><span>${toCurrency(booking.reservation_total)}</span></div>
    <div class="info-card"><strong>Estimated Remaining Balance</strong><span>${toCurrency(booking.estimated_balance)}</span></div>
  `;

  if (reservationTaxesList) {
    reservationTaxesList.innerHTML = (booking.taxes?.length
      ? booking.taxes.map((tax) => `
        <label class="tax-row">
          <span class="tax-meta">
            <input type="checkbox" class="tax-toggle" data-tax-id="${tax.id}" ${tax.enabled ? "checked" : ""} />
            <span>
              <strong>${tax.name} ${tax.tax_type === "percent" ? `${tax.rate.toFixed(2)}%` : toCurrency(tax.rate)}</strong>
              <small>${tax.level} (${tax.code})</small>
            </span>
          </span>
          <strong>${toCurrency(tax.applied_amount)}</strong>
        </label>
      `).join("")
      : '<p class="muted">No taxes configured for this hotel.</p>');
  }

  if (stayInfoBox) {
    stayInfoBox.innerHTML = `
      <p><strong>Arrival Date:</strong> ${formatDate(booking.check_in_date)}</p>
      <p><strong>Departure Date:</strong> ${formatDate(booking.check_out_date)}</p>
      <p><strong>Checked In:</strong> ${booking.checked_in_at ? formatDateTime(booking.checked_in_at) : "-"}</p>
      <p><strong>Checked Out:</strong> ${booking.checked_out_at ? formatDateTime(booking.checked_out_at) : "-"}</p>
    `;
  }

  if (roomInfoBox) {
    roomInfoBox.innerHTML = `
      <p><strong>Room Number:</strong> ${booking.room_no}</p>
      <p><strong>Room Type:</strong> ${booking.room_type}</p>
      <p><strong>Room Code:</strong> ${booking.room_type === "Two Beds" ? "NQQ1" : booking.room_type === "King Size" ? "NKG1" : booking.room_type === "Handicapped 1" ? "NQQ1 ADA" : "NKG1 ADA"}</p>
    `;
  }

  if (reservationActionPanel) {
    const canCollectPayment = booking.status === "Reserved";
    const canCheckInToday = booking.check_in_date === getTodayIso();
    reservationActionPanel.classList.toggle("hidden", !canCollectPayment);
    if (canCollectPayment) {
      reservationActionBookingLabel.value = `#${booking.id} - ${booking.guest_name} (${booking.room_type} ${booking.room_no})`;
      reservationActionAmount.value = Number(booking.estimated_balance || 0) > 0
        ? String(Number(booking.estimated_balance || 0))
        : "";
      reservationActionMethod.value = "";
      reservationActionAddon.value = "None";
      reservationActionSummary.innerHTML = `
        <p><strong>Arrival Date:</strong> ${formatDate(booking.check_in_date)}</p>
        <p><strong>Room Total:</strong> ${toCurrency(booking.room_total)}</p>
        <p><strong>Manual Charges:</strong> ${toCurrency(booking.charge_total || 0)}</p>
        <p><strong>Taxes:</strong> ${toCurrency(booking.tax_total)}</p>
        <p><strong>Reservation Total:</strong> ${toCurrency(booking.reservation_total)}</p>
        <p><strong>Current Balance:</strong> ${toCurrency(booking.estimated_balance)}</p>
        <p><strong>Total Paid:</strong> ${toCurrency(paymentSummary.total)}</p>
      `;
      reservationActionHint.textContent = canCheckInToday
        ? "Collect payment now if needed, or check in and keep the remaining balance in the folio."
        : `This guest can be checked in on ${formatDate(booking.check_in_date)}. You can still collect payment now.`;
      reservationCheckInBtn.disabled = !canCheckInToday;
      updateReservationActionPaymentHint();
    }
  }

  if (stayEditForm && editCheckInDate && editCheckOutDate) {
    editCheckInDate.value = booking.check_in_date;
    editCheckOutDate.value = booking.check_out_date;
    editCheckInDate.disabled = booking.status === "Checked-in";
    stayEditForm.classList.add("hidden");
    syncAllDateDisplays();
    syncDateMinimums();
  }

  if (roomEditForm && editRoomType && editRoomNo) {
    editRoomType.value = booking.room_type;
    editRoomNo.value = booking.room_no;
    roomEditForm.classList.add("hidden");
  }

  if (folioSummaryBox) {
    folioSummaryBox.innerHTML = `
      <div class="info-card"><strong>Room Total</strong><span>${toCurrency(booking.room_total)}</span></div>
      <div class="info-card"><strong>Manual Charges</strong><span>${toCurrency(booking.charge_total || 0)}</span></div>
      <div class="info-card"><strong>Taxes</strong><span>${toCurrency(booking.tax_total)}</span></div>
      <div class="info-card"><strong>Reservation Total</strong><span>${toCurrency(booking.reservation_total)}</span></div>
      <div class="info-card"><strong>Total Paid</strong><span>${toCurrency(paymentSummary.total)}</span></div>
      <div class="info-card"><strong>Payments</strong><span>${paymentSummary.count}</span></div>
      <div class="info-card"><strong>Remaining Balance</strong><span>${toCurrency(booking.estimated_balance)}</span></div>
    `;
  }
  if (folioCollectPaymentBtn && folioPaymentForm && folioPaymentAmount && folioPaymentMethod && folioPaymentAddon) {
    const canPostPayment = !["Checked-out", "Canceled"].includes(booking.status);
    folioPostChargeBtn?.classList.toggle("hidden", booking.status === "Checked-out" || booking.status === "Canceled");
    folioCollectPaymentBtn.classList.toggle("hidden", !canPostPayment);
    folioChargeForm?.classList.add("hidden");
    folioPaymentForm.classList.add("hidden");
    if (folioChargeDescription) folioChargeDescription.value = "";
    if (folioChargeAmount) folioChargeAmount.value = "";
    folioPaymentAmount.value = Number(booking.estimated_balance || 0) > 0 ? String(Number(booking.estimated_balance || 0)) : "";
    folioPaymentMethod.value = "";
    folioPaymentAddon.value = "None";
    updateFolioPaymentHint();
  }

  const stayDates = buildStayDates(booking.check_in_date, booking.check_out_date);
  rateTableBody.innerHTML = stayDates.map((dateValue) => `
    <tr>
      <td>${formatDate(dateValue)}</td>
      <td>${toCurrency(booking.nightly_rate)}</td>
    </tr>
  `).join("");

  const payments = getPaymentsForBooking(booking.id);
  reservationPaymentList.innerHTML = payments.length
    ? payments.map((payment) => `<li><strong>${toCurrency(payment.amount)}</strong> | ${payment.method} | Add-on: ${payment.addon} | ${formatDateTime(payment.created_at)}</li>`).join("")
    : '<li class="empty">No payments recorded for this reservation.</li>';
  reservationChargeList.innerHTML = booking.charges?.length
    ? booking.charges.map((charge) => `<li><strong>${charge.description}</strong> | ${toCurrency(charge.amount)} | ${formatDateTime(charge.created_at)}</li>`).join("")
    : '<li class="empty">No manual charges for this reservation.</li>';

  if (booking.status === "Checked-in") {
    extendCheckOutDateInput.value = booking.check_out_date;
    extendStayForm.classList.add("hidden");
    syncAllDateDisplays();
    syncDateMinimums();
  } else {
    extendStayForm.classList.add("hidden");
    resetExtensionEstimate();
    syncAllDateDisplays();
    syncDateMinimums();
  }
}

function resetExtensionEstimate() {
  state.extensionEstimate = null;
  state.extensionPaymentPosted = false;
  extensionEstimateBox.classList.add("hidden");
  extensionEstimateTitle.textContent = "Stay Change Summary";
  extensionEstimateText.textContent = "Choose a different check-out date to calculate the balance change.";
}

function calculateExtensionEstimate() {
  const booking = getBookingById(extendBookingIdInput.value);
  const newCheckOutDate = extendCheckOutDateInput.value;
  if (!booking || !newCheckOutDate || newCheckOutDate === booking.check_out_date) {
    resetExtensionEstimate();
    return null;
  }

  const currentEnd = new Date(`${booking.check_out_date}T00:00:00`);
  const newEnd = new Date(`${newCheckOutDate}T00:00:00`);
  const changedNights = Math.round((newEnd - currentEnd) / 86400000);
  const additionalBalance = changedNights * Number(booking.nightly_rate || 0);
  state.extensionEstimate = {
    bookingId: booking.id,
    extraNights: changedNights,
    additionalBalance,
    newCheckOutDate
  };
  state.extensionPaymentPosted = false;
  extensionEstimateBox.classList.remove("hidden");
  if (changedNights > 0) {
    extensionEstimateTitle.textContent = `Estimated Added Balance: ${toCurrency(additionalBalance)}`;
    extensionEstimateText.textContent = `${changedNights} additional night(s) at ${toCurrency(booking.nightly_rate)} per night.`;
  } else {
    extensionEstimateTitle.textContent = `Estimated Credit: ${toCurrency(Math.abs(additionalBalance))}`;
    extensionEstimateText.textContent = `${Math.abs(changedNights)} reduced night(s). The folio balance will update after saving the new date.`;
  }
  return state.extensionEstimate;
}

function openReservationPage(bookingId) {
  const booking = getBookingById(bookingId);
  if (!booking) {
    showFlash("Reservation not found.", "error");
    return;
  }
  setReservationSelection(booking);
  setActivePage("reservation");
  renderReservationDetail();
}

function openFolioPaymentForBooking(booking) {
  if (!booking) return;
  openReservationPage(booking.id);
  folioChargeForm?.classList.add("hidden");
  folioPaymentForm?.classList.remove("hidden");
  if (folioPaymentAmount) {
    folioPaymentAmount.value = Number(booking.estimated_balance || 0) > 0 ? String(Number(booking.estimated_balance || 0)) : "";
    folioPaymentAmount.focus();
  }
}

function startReservationFlow(mode) {
  state.wizardMode = mode;
  state.selectedReservationId = null;
  state.extensionEstimate = null;
  state.extensionPaymentPosted = false;
  bookingForm.reset();
  paymentForm.reset();
  selectedBookingIdInput.value = "";
  selectedBookingLabelInput.value = "";
  paymentMethodHint.textContent = "";
  wizardModeHint.textContent = mode === "walkin"
    ? "Walk-In: today's date is prefilled. Step 1 of 2: complete the stay details first."
    : "Step 1 of 2: choose dates, room, occupants, rate, and guest details.";

  if (mode === "walkin") {
    const today = getTodayIso();
    const tomorrowDate = new Date(`${today}T00:00:00`);
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    checkInDateInput.value = today;
    checkOutDateInput.value = tomorrowDate.toISOString().slice(0, 10);
  }

  syncAllDateDisplays();
  syncDateMinimums();
  setWizardStep(1);
  setActivePage("wizard");
}

function updatePaymentMethodHint() {
  const method = document.getElementById("paymentMethod").value;
  if (method === "Cash") {
    paymentMethodHint.textContent = "Cash selected. Enter the amount collected from the guest, then click Collect Payment.";
  } else if (method === "Card") {
    paymentMethodHint.textContent = "Card selected. Take the guest card, then click Collect Payment to post it to this reservation.";
  } else {
    paymentMethodHint.textContent = "";
  }
}

function updateReservationActionPaymentHint() {
  if (!reservationActionPaymentHint) return;
  const method = reservationActionMethod?.value || "";
  if (method === "Cash") {
    reservationActionPaymentHint.textContent = "Cash selected. Enter the amount collected from the guest, then click Collect Payment.";
  } else if (method === "Card") {
    reservationActionPaymentHint.textContent = "Card selected. Take the guest card, then click Collect Payment to post it to this reservation.";
  } else {
    reservationActionPaymentHint.textContent = "";
  }
}

function updateFolioPaymentHint() {
  if (!folioPaymentHint) return;
  const method = folioPaymentMethod?.value || "";
  if (method === "Cash") {
    folioPaymentHint.textContent = "Cash selected. Enter the amount collected from the guest, then click Post Payment.";
  } else if (method === "Card") {
    folioPaymentHint.textContent = "Card selected. Take the guest card, then click Post Payment to record it in the folio.";
  } else {
    folioPaymentHint.textContent = "";
  }
}

async function collectPaymentForBooking(bookingId, amount, method, addon) {
  return api("/api/payments", {
    method: "POST",
    body: {
      bookingId,
      amount: Number(amount),
      method,
      addon
    }
  });
}

async function postChargeForBooking(bookingId, description, amount) {
  return api(`/api/bookings/${bookingId}/charges`, {
    method: "POST",
    body: {
      description,
      amount: Number(amount)
    }
  });
}

async function checkInBooking(bookingId) {
  return api(`/api/bookings/${bookingId}/checkin`, { method: "POST" });
}

function printGuestDocument(bookingId) {
  const booking = getBookingById(bookingId);
  if (!booking) {
    showFlash("Booking not found for printing.", "error");
    return;
  }
  const hotelName = state.currentUser?.hotelName || "Wingate Kansas City";

  const payments = getPaymentsForBooking(bookingId);
  const totalPaid = payments.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const rateRows = buildStayDates(booking.check_in_date, booking.check_out_date)
    .map((dateValue) => `<tr><td>${formatDate(dateValue)}</td><td>${toCurrency(booking.nightly_rate)}</td></tr>`)
    .join("");
  const paymentRows = payments.length
    ? payments.map((item) => `
      <tr>
        <td>${formatDateTime(item.created_at)}</td>
        <td>${item.method}</td>
        <td>${item.addon}</td>
        <td>${toCurrency(item.amount)}</td>
      </tr>`).join("")
    : '<tr><td colspan="4">No payments recorded</td></tr>';
  const appliedTaxes = (booking.taxes || []).filter((tax) => tax.enabled && Number(tax.applied_amount || 0) > 0);
  const chargeItems = (booking.charges || []).filter((charge) => Number(charge.amount || 0) > 0);
  const taxRows = appliedTaxes.length
    ? appliedTaxes.map((tax) => `
      <tr>
        <td>${tax.name}</td>
        <td>${tax.tax_type === "percent" ? `${tax.rate.toFixed(2)}%` : toCurrency(tax.rate)}</td>
        <td>${toCurrency(tax.applied_amount)}</td>
      </tr>
    `).join("")
    : "";
  const chargeRows = chargeItems.length
    ? chargeItems.map((charge) => `
      <tr>
        <td>${formatDateTime(charge.created_at)}</td>
        <td>${charge.description}</td>
        <td>${toCurrency(charge.amount)}</td>
      </tr>
    `).join("")
    : "";
  const taxesSection = appliedTaxes.length ? `
      <h2>Applied Taxes</h2>
      <table>
        <thead><tr><th>Tax</th><th>Rate</th><th>Amount</th></tr></thead>
        <tbody>${taxRows}</tbody>
      </table>
      <div class="total">Taxes: ${toCurrency(booking.tax_total)}</div>
  ` : "";
  const chargesSection = chargeItems.length ? `
      <h2>Manual Charges</h2>
      <table>
        <thead><tr><th>Date/Time</th><th>Description</th><th>Amount</th></tr></thead>
        <tbody>${chargeRows}</tbody>
      </table>
      <div class="total">Manual Charges: ${toCurrency(booking.charge_total || 0)}</div>
  ` : "";

  const content = `
    <!DOCTYPE html>
    <html lang="en-US">
    <head>
      <meta charset="UTF-8" />
      <title>Reservation Receipt - #${booking.id}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 24px; color: #111827; }
        h1 { margin: 0 0 8px; }
        h2 { margin-top: 20px; }
        p { margin: 4px 0; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th, td { border: 1px solid #d1d5db; padding: 8px; text-align: left; font-size: 13px; }
        th { background: #f3f4f6; }
        .summary { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 18px; }
        .total { margin-top: 12px; font-weight: 700; text-align: right; }
      </style>
    </head>
    <body>
      <h1>${hotelName}</h1>
      <p>Reservation Receipt</p>
      <p>Printed On: ${formatDateTime(new Date().toISOString())}</p>
      <div class="summary">
        <p><strong>Booking ID:</strong> ${booking.id}</p>
        <p><strong>Status:</strong> ${booking.status}</p>
        <p><strong>Guest:</strong> ${booking.guest_name}</p>
        <p><strong>Phone:</strong> ${booking.guest_phone}</p>
        <p><strong>Address:</strong> ${booking.guest_address || "-"}</p>
        <p><strong>Document ID:</strong> ${booking.document_id_type ? `${booking.document_id_type}${booking.document_id_number ? ` - ${booking.document_id_number}` : ""}` : (booking.document_id_number || "-")}</p>
        <p><strong>Market Source:</strong> ${booking.market_source || "-"}</p>
        <p><strong>Room:</strong> ${booking.room_type} (${booking.room_no})</p>
        <p><strong>Occupants:</strong> ${booking.occupant_count}</p>
        <p><strong>Check-in:</strong> ${formatDate(booking.check_in_date)}</p>
        <p><strong>Check-out:</strong> ${formatDate(booking.check_out_date)}</p>
      </div>
      <h2>Nightly Rate</h2>
      <table>
        <thead><tr><th>Date</th><th>Nightly Rate</th></tr></thead>
        <tbody>${rateRows}</tbody>
      </table>
      <h2>Payments</h2>
      <table>
        <thead><tr><th>Date/Time</th><th>Method</th><th>Add-on</th><th>Amount</th></tr></thead>
        <tbody>${paymentRows}</tbody>
      </table>
      ${taxesSection}
      ${chargesSection}
      <div class="total">Room Total: ${toCurrency(booking.room_total)}</div>
      <div class="total">Reservation Total: ${toCurrency(booking.reservation_total)}</div>
      <div class="total">Total Paid: ${toCurrency(totalPaid)}</div>
      <div class="total">Estimated Balance: ${toCurrency(booking.estimated_balance)}</div>
      <script>window.onload = function(){ window.print(); };</script>
    </body>
    </html>`;

  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    showFlash("Please allow pop-ups to print documents.", "error");
    return;
  }
  printWindow.document.open();
  printWindow.document.write(content);
  printWindow.document.close();
}

function toggleAccess() {
  const permissions = permissionMap[state.currentUser.role];
  staffPanel.classList.toggle("hidden", state.currentUser.role !== "admin");
  monthlyPanel.classList.toggle("hidden", !["admin", "manager"].includes(state.currentUser.role));
  ratesPanel.classList.toggle("hidden", !["admin", "manager"].includes(state.currentUser.role));
  adminHotelSelect?.classList.toggle("hidden", state.currentUser.role !== "admin");

  const bookingButton = bookingForm?.querySelector("button[type='submit']");
  if (bookingButton) bookingButton.disabled = !permissions.canAddBooking;
  if (collectPaymentBtn) collectPaymentBtn.disabled = !permissions.canPayment;
  if (checkInSelectedBtn) checkInSelectedBtn.disabled = !permissions.canCheckOut;
}

function showDashboard() {
  clearFlash();
  loginView.classList.add("hidden");
  dashboardView.classList.remove("hidden");
  dashboardTitle.textContent = `${state.currentUser.hotelName} Dashboard`;
  welcomeText.textContent = `Welcome ${state.currentUser.username}.`;
  roleBadge.textContent = permissionMap[state.currentUser.role].title;
  updateHotelBranding();
  toggleAccess();
  setActivePage(state.activePage);
  renderStats();
  renderBookings();
  renderMonthly();
  renderRatesEditor();
  renderOperationsWidgets();
  renderDrilldown();
  renderReservationDetail();
  renderRoomNumberOptions();
  syncAllDateDisplays();
  syncDateMinimums();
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
  if (state.currentUser.role === "admin") {
    await loadHotels();
  }
  const [bookings, canceledBookings, payments, stats, bank] = await Promise.all([
    api("/api/bookings"),
    api("/api/bookings/cancellations"),
    api("/api/payments"),
    api("/api/stats"),
    api("/api/bank")
  ]);
  state.bookings = bookings;
  state.canceledBookings = canceledBookings;
  state.payments = payments;
  state.stats = stats;
  state.bank = bank;
  state.roomStatuses = await api("/api/rooms");
  await loadRoomRates(getCurrentMonthValue());
  if (["admin", "manager"].includes(state.currentUser.role)) {
    const monthValue = monthInput?.value || getCurrentMonthValue();
    if (monthInput) monthInput.value = monthValue;
    state.monthly = await api(`/api/reports/monthly?month=${encodeURIComponent(monthValue)}`);
  } else {
    state.monthly = {
      month: getCurrentMonthValue(),
      bookingsCreated: 0,
      checkIns: 0,
      departures: 0,
      paymentsCount: 0,
      revenue: 0
    };
  }
  renderStats();
  renderBankPanel();
  renderBookings();
  renderMonthly();
  renderRatesEditor();
  renderOperationsWidgets();
  renderDrilldown();
  renderWizardSummary();
  renderReservationDetail();
  updateHotelBranding();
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
    state.currentUser = await api("/api/login", { method: "POST", body: { role, username, password } });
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

  const body = {
    guestName: `${document.getElementById("guestFirstName").value.trim()} ${document.getElementById("guestLastName").value.trim()}`.trim(),
    guestPhone: document.getElementById("guestPhone").value.trim(),
    guestAddress: document.getElementById("guestAddress").value.trim(),
    documentIdType: document.getElementById("documentIdType").value.trim(),
    documentIdNumber: document.getElementById("documentIdNumber").value.trim(),
    marketSource: document.getElementById("marketSource").value.trim(),
    roomType: document.getElementById("roomType").value,
    roomNo: document.getElementById("roomNo").value.trim(),
    occupantCount: Number(document.getElementById("occupantCount").value),
    nightlyRate: Number(document.getElementById("nightlyRate").value),
    checkInDate: document.getElementById("checkInDate").value,
    checkOutDate: document.getElementById("checkOutDate").value
  };

  try {
    const createdBooking = await api("/api/bookings", { method: "POST", body });
    await fetchAllData();
    const booking = getBookingById(createdBooking.id);
    setReservationSelection(booking);
    renderWizardSummary();
    document.getElementById("paymentAmount").value = booking.estimated_balance || booking.room_total;
    setWizardStep(2);
    showFlash("Reservation saved. Collect payment next.", "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});

paymentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFlash();
  const bookingId = Number(selectedBookingIdInput.value || 0);
  if (!bookingId) {
    showFlash("Start a reservation first.", "error");
    return;
  }

  try {
    await collectPaymentForBooking(
      bookingId,
      document.getElementById("paymentAmount").value,
      document.getElementById("paymentMethod").value,
      document.getElementById("paymentAddon").value
    );
    await fetchAllData();
    renderWizardSummary();
    showFlash("Payment collected successfully.", "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});

checkInSelectedBtn.addEventListener("click", async () => {
  clearFlash();
  const bookingId = Number(selectedBookingIdInput.value || 0);
  if (!bookingId) {
    showFlash("Start a reservation first.", "error");
    return;
  }
  try {
    await checkInBooking(bookingId);
    await fetchAllData();
    openReservationPage(bookingId);
    showFlash("Guest checked in successfully.", "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});

reservationActionForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFlash();
  const booking = getBookingById(state.selectedReservationId);
  if (!booking) {
    showFlash("Open a reservation first.", "error");
    return;
  }
  try {
    await collectPaymentForBooking(
      booking.id,
      reservationActionAmount.value,
      reservationActionMethod.value,
      reservationActionAddon.value
    );
    await fetchAllData();
    openReservationPage(booking.id);
    showFlash("Payment collected successfully.", "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});

folioPaymentForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFlash();
  const booking = getBookingById(state.selectedReservationId);
  if (!booking) {
    showFlash("Open a reservation first.", "error");
    return;
  }
  try {
    await collectPaymentForBooking(
      booking.id,
      folioPaymentAmount.value,
      folioPaymentMethod.value,
      folioPaymentAddon.value
    );
    await fetchAllData();
    openReservationPage(booking.id);
    showFlash("Payment posted to folio successfully.", "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});

folioChargeForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFlash();
  const booking = getBookingById(state.selectedReservationId);
  if (!booking) {
    showFlash("Open a reservation first.", "error");
    return;
  }
  try {
    await postChargeForBooking(
      booking.id,
      folioChargeDescription.value.trim(),
      folioChargeAmount.value
    );
    await fetchAllData();
    openReservationPage(booking.id);
    showFlash("Manual charge posted to folio successfully.", "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});

reservationCheckInBtn?.addEventListener("click", async () => {
  clearFlash();
  const booking = getBookingById(state.selectedReservationId);
  if (!booking) {
    showFlash("Open a reservation first.", "error");
    return;
  }
  try {
    await checkInBooking(booking.id);
    await fetchAllData();
    openReservationPage(booking.id);
    showFlash("Guest checked in successfully.", "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});

reservationTopCheckInBtn?.addEventListener("click", async () => {
  clearFlash();
  const booking = getBookingById(state.selectedReservationId);
  if (!booking) {
    showFlash("Open a reservation first.", "error");
    return;
  }
  try {
    await checkInBooking(booking.id);
    await fetchAllData();
    openReservationPage(booking.id);
    if (Number(booking.estimated_balance || 0) > 0) {
      showFlash(`Guest checked in successfully. Remaining balance: ${toCurrency(booking.estimated_balance)}.`, "success");
    } else {
      showFlash("Guest checked in successfully.", "success");
    }
  } catch (error) {
    showFlash(error.message, "error");
  }
});

reservationTopCancelBtn?.addEventListener("click", async () => {
  clearFlash();
  const booking = getBookingById(state.selectedReservationId);
  if (!booking) {
    showFlash("Open a reservation first.", "error");
    return;
  }
  try {
    await api(`/api/bookings/${booking.id}/cancel`, { method: "POST" });
    await fetchAllData();
    state.bookingFilter = "cancellations";
    setActivePage("bookings");
    showFlash("Reservation canceled successfully.", "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});

reservationTopCheckOutBtn?.addEventListener("click", async () => {
  clearFlash();
  const booking = getBookingById(state.selectedReservationId);
  if (!booking) {
    showFlash("Open a reservation first.", "error");
    return;
  }
  if (Number(booking.estimated_balance || 0) > 0) {
    openFolioPaymentForBooking(booking);
    showFlash(`Collect the remaining balance first: ${toCurrency(booking.estimated_balance)}.`, "error");
    return;
  }
  try {
    await api(`/api/bookings/${booking.id}/checkout`, { method: "POST" });
    await fetchAllData();
    openReservationPage(booking.id);
    showFlash("Guest checked out successfully.", "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});

reservationTopPrintBtn?.addEventListener("click", () => {
  const booking = getBookingById(state.selectedReservationId);
  if (!booking) {
    showFlash("Open a reservation first.", "error");
    return;
  }
  printGuestDocument(booking.id);
});

extendCheckOutDateInput?.addEventListener("change", () => {
  calculateExtensionEstimate();
});

postExtensionPaymentBtn?.addEventListener("click", async () => {
  clearFlash();
  const estimate = calculateExtensionEstimate();
  if (!estimate) {
    showFlash("Choose a different check-out date first.", "error");
    return;
  }
  if (estimate.additionalBalance <= 0) {
    showFlash("No extra payment is needed for this date change.", "error");
    return;
  }
  if (!extendPaymentMethodInput.value) {
    showFlash("Select a payment method for the extension.", "error");
    return;
  }
  try {
    await api("/api/payments", {
      method: "POST",
      body: {
        bookingId: estimate.bookingId,
        amount: estimate.additionalBalance,
        method: extendPaymentMethodInput.value,
        addon: "None"
      }
    });
    state.extensionPaymentPosted = true;
    await fetchAllData();
    extensionEstimateBox.classList.remove("hidden");
    extensionEstimateTitle.textContent = `Extension payment posted: ${toCurrency(estimate.additionalBalance)}`;
    extensionEstimateText.textContent = "The added balance was posted. You can now save the new check-out date.";
    showFlash("Extension payment posted.", "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});

extendStayForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFlash();
  const bookingId = Number(extendBookingIdInput.value || 0);
  const estimate = calculateExtensionEstimate();
  if (!bookingId || !estimate) {
    showFlash("Choose a different check-out date first.", "error");
    return;
  }
  try {
    await api(`/api/bookings/${bookingId}/extend`, {
      method: "POST",
      body: { checkOutDate: estimate.newCheckOutDate }
    });
    await fetchAllData();
    resetExtensionEstimate();
    openReservationPage(bookingId);
    if (!state.extensionPaymentPosted && estimate.additionalBalance > 0) {
      showFlash(`Stay extended successfully. Remaining added balance: ${toCurrency(estimate.additionalBalance)}.`, "success");
    } else if (estimate.additionalBalance < 0) {
      showFlash(`Stay updated successfully. Credit change: ${toCurrency(Math.abs(estimate.additionalBalance))}.`, "success");
    } else {
      showFlash("Stay extended successfully.", "success");
    }
  } catch (error) {
    showFlash(error.message, "error");
  }
});

staffForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFlash();
  try {
    await api("/api/users", {
      method: "POST",
      body: {
        role: document.getElementById("staffRole").value,
        username: document.getElementById("staffUsername").value.trim(),
        password: document.getElementById("staffPassword").value.trim(),
        hotelId: staffHotelSelect?.value
      }
    });
    staffForm.reset();
    showFlash("Staff account created.", "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});

adminPasswordForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFlash();
  const currentPassword = document.getElementById("adminCurrentPassword").value;
  const newPassword = document.getElementById("adminNewPassword").value;
  const confirmPassword = document.getElementById("adminConfirmPassword").value;

  if (newPassword !== confirmPassword) {
    showFlash("New password and confirm password must match.", "error");
    return;
  }

  try {
    await api("/api/admin/change-password", {
      method: "POST",
      body: {
        currentPassword,
        newPassword
      }
    });
    adminPasswordForm.reset();
    showFlash("Admin password changed successfully.", "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});

hotelForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFlash();
  try {
    await api("/api/hotels", {
      method: "POST",
      body: {
        name: document.getElementById("hotelName").value.trim(),
        code: document.getElementById("hotelCode").value.trim()
      }
    });
    hotelForm.reset();
    await loadHotels();
    showFlash("Hotel added successfully.", "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});

monthInput?.addEventListener("change", async () => {
  if (!["admin", "manager"].includes(state.currentUser?.role)) return;
  try {
    state.monthly = await api(`/api/reports/monthly?month=${encodeURIComponent(monthInput.value)}`);
    renderMonthly();
    renderRevenueCards();
  } catch (error) {
    showFlash(error.message, "error");
  }
});

defaultRatesForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFlash();
  const defaults = [
    { roomType: "King Size", nightlyRate: Number(defaultRateKingSize.value || 0) },
    { roomType: "Two Beds", nightlyRate: Number(defaultRateTwoBeds.value || 0) },
    { roomType: "Handicapped 1", nightlyRate: Number(defaultRateHandicapped1.value || 0) },
    { roomType: "Handicapped 2", nightlyRate: Number(defaultRateHandicapped2.value || 0) }
  ];
  try {
    await api("/api/rates", { method: "POST", body: { defaults } });
    await loadRoomRates(getCurrentMonthValue());
    autofillNightlyRate();
    showFlash("Default room prices saved.", "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});

overrideRateForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFlash();
  if (!overrideRateDate.value || !overrideRoomType.value) {
    showFlash("Choose a date and room type for the override.", "error");
    return;
  }
  try {
    await api("/api/rates", {
      method: "POST",
      body: {
        rates: [{
          rateDate: overrideRateDate.value,
          roomType: overrideRoomType.value,
          nightlyRate: Number(overrideNightlyRate.value || 0)
        }]
      }
    });
    await loadRoomRates(overrideRateDate.value.slice(0, 7));
    autofillNightlyRate();
    overrideRateForm.reset();
    showFlash("Special date override saved.", "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});

document.getElementById("paymentMethod")?.addEventListener("change", updatePaymentMethodHint);
reservationActionMethod?.addEventListener("change", updateReservationActionPaymentHint);
folioPaymentMethod?.addEventListener("change", updateFolioPaymentHint);
document.getElementById("roomType")?.addEventListener("change", autofillNightlyRate);
document.getElementById("checkInDate")?.addEventListener("change", autofillNightlyRate);
bookingSearchInput?.addEventListener("input", () => {
  state.bookingSearch = bookingSearchInput.value;
  renderBookings();
});
bookingRoomFilter?.addEventListener("change", () => {
  state.bookingRoomFilter = bookingRoomFilter.value;
  renderBookings();
});
bookingRoomSort?.addEventListener("change", () => {
  state.bookingRoomSort = bookingRoomSort.value;
  renderBookings();
});
[checkInDateInput, checkOutDateInput, overrideRateDate, editCheckInDate, editCheckOutDate, extendCheckOutDateInput]
  .forEach((input) => input?.addEventListener("change", () => {
    syncAllDateDisplays();
    syncDateMinimums();
  }));
guestProfileToggle?.addEventListener("click", () => {
  reservationDetailMeta?.classList.toggle("hidden");
});
folioToggleBtn?.addEventListener("click", () => {
  folioDetailsPanel?.classList.toggle("hidden");
  if (folioToggleBtn) {
    folioToggleBtn.textContent = folioDetailsPanel?.classList.contains("hidden") ? "Guest Folio" : "Hide Folio";
  }
});
folioCollectPaymentBtn?.addEventListener("click", () => {
  const booking = getBookingById(state.selectedReservationId);
  if (!booking) {
    showFlash("Open a reservation first.", "error");
    return;
  }
  if (booking.status === "Checked-out") {
    showFlash("Checked-out reservations cannot collect more payments.", "error");
    return;
  }
  folioPaymentForm?.classList.toggle("hidden");
  if (!folioPaymentForm?.classList.contains("hidden")) {
    folioPaymentAmount?.focus();
  }
});
folioPostChargeBtn?.addEventListener("click", () => {
  const booking = getBookingById(state.selectedReservationId);
  if (!booking) {
    showFlash("Open a reservation first.", "error");
    return;
  }
  if (booking.status === "Checked-out" || booking.status === "Canceled") {
    showFlash(`${booking.status} reservations cannot add charges.`, "error");
    return;
  }
  folioPaymentForm?.classList.add("hidden");
  folioChargeForm?.classList.toggle("hidden");
  if (!folioChargeForm?.classList.contains("hidden")) {
    folioChargeDescription?.focus();
  }
});
reservationTaxesList?.addEventListener("change", async (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || !target.classList.contains("tax-toggle")) return;
  const booking = getBookingById(state.selectedReservationId);
  if (!booking) {
    showFlash("Open a reservation first.", "error");
    return;
  }
  const taxes = Array.from(reservationTaxesList.querySelectorAll(".tax-toggle")).map((checkbox) => ({
    taxId: Number(checkbox.dataset.taxId),
    enabled: checkbox.checked
  }));
  try {
    await api(`/api/bookings/${booking.id}/taxes`, {
      method: "POST",
      body: { taxes }
    });
    await fetchAllData();
    openReservationPage(booking.id);
    showFlash("Taxes updated for this reservation.", "success");
  } catch (error) {
    showFlash(error.message, "error");
    target.checked = !target.checked;
  }
});
stayEditBtn?.addEventListener("click", () => {
  const booking = getBookingById(state.selectedReservationId);
  if (!booking) {
    showFlash("Open a reservation first.", "error");
    return;
  }
  roomEditForm?.classList.add("hidden");
  if (booking.status === "Checked-in") {
    extendBookingIdInput.value = String(booking.id);
    extendBookingLabelInput.value = `#${booking.id} - ${booking.guest_name} (${booking.room_type} ${booking.room_no})`;
    extendCheckOutDateInput.value = booking.check_out_date;
    resetExtensionEstimate();
    extendStayForm?.classList.remove("hidden");
    extendStayForm?.scrollIntoView({ behavior: "smooth", block: "start" });
    extendCheckOutDateInput?.focus();
    return;
  }
  extendStayForm?.classList.add("hidden");
  editCheckInDate.value = booking.check_in_date;
  editCheckOutDate.value = booking.check_out_date;
  stayEditForm?.classList.remove("hidden");
  stayEditForm?.scrollIntoView({ behavior: "smooth", block: "start" });
  editCheckInDate?.focus();
});
roomEditBtn?.addEventListener("click", () => {
  const booking = getBookingById(state.selectedReservationId);
  if (!booking) {
    showFlash("Open a reservation first.", "error");
    return;
  }
  extendStayForm?.classList.add("hidden");
  stayEditForm?.classList.add("hidden");
  editRoomType.value = booking.room_type;
  editRoomNo.value = booking.room_no;
  roomEditForm?.classList.remove("hidden");
  roomEditForm?.scrollIntoView({ behavior: "smooth", block: "start" });
  editRoomNo?.focus();
});
roomAssignBtn?.addEventListener("click", () => {
  const booking = getBookingById(state.selectedReservationId);
  if (!booking) {
    showFlash("Open a reservation first.", "error");
    return;
  }
  extendStayForm?.classList.add("hidden");
  stayEditForm?.classList.add("hidden");
  editRoomType.value = booking.room_type;
  editRoomNo.value = "";
  roomEditForm?.classList.remove("hidden");
  roomEditForm?.scrollIntoView({ behavior: "smooth", block: "start" });
  editRoomNo?.focus();
});
adminHotelSelect?.addEventListener("change", async () => {
  try {
    const result = await api("/api/admin/hotel-context", {
      method: "POST",
      body: { hotelId: Number(adminHotelSelect.value) }
    });
    state.currentUser.hotelId = result.hotelId;
    state.currentUser.hotelName = result.hotelName;
    state.currentUser.hotelCode = result.hotelCode;
    await fetchAllData();
    showDashboard();
    showFlash(`Switched to ${result.hotelName}.`, "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});

navOpsBtn?.addEventListener("click", () => setActivePage("operations"));
navBookingsBtn?.addEventListener("click", () => {
  state.bookingFilter = "all";
  renderStats();
  renderBookings();
  renderDrilldown();
  setActivePage("bookings");
});
backToBookingsBtn?.addEventListener("click", () => setActivePage("bookings"));
backFromWizardBtn?.addEventListener("click", () => setActivePage("operations"));
newReservationBtn?.addEventListener("click", () => startReservationFlow("reservation"));
walkInBtn?.addEventListener("click", () => startReservationFlow("walkin"));
rateCalendarBtn?.addEventListener("click", openRateCalendar);
closeRateCalendarBtn?.addEventListener("click", closeRateCalendar);
rateCalendarModal?.addEventListener("click", (event) => {
  if (event.target instanceof HTMLElement && event.target.dataset.closeModal === "true") {
    closeRateCalendar();
  }
});
printMonthlyReportBtn?.addEventListener("click", printMonthlyReport);
drilldownPrintBtn?.addEventListener("click", printCurrentReservationList);
bookingsPrintBtn?.addEventListener("click", printCurrentReservationList);
openBankBtn?.addEventListener("click", async () => {
  try {
    state.bank = await api("/api/bank/open", { method: "POST", body: { openingAmount: 0 } });
    renderBankPanel();
    showFlash("Bank opened for today.", "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});
closeBankBtn?.addEventListener("click", async () => {
  try {
    state.bank = await api("/api/bank/close", { method: "POST" });
    renderBankPanel();
    printBankSummary();
    showFlash("Bank closed for today.", "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});
printBankBtn?.addEventListener("click", printBankSummary);
clearFilterBtn?.addEventListener("click", async () => {
  state.bookingFilter = "all";
  state.bookingSearch = "";
  state.bookingRoomFilter = "";
  state.bookingRoomSort = "asc";
  if (bookingSearchInput) bookingSearchInput.value = "";
  if (bookingRoomFilter) bookingRoomFilter.value = "";
  if (bookingRoomSort) bookingRoomSort.value = "asc";
  await fetchAllData();
  setActivePage("bookings");
});

statsGrid?.addEventListener("click", async (event) => {
  const card = event.target.closest("[data-filter]");
  if (!card) return;
  state.bookingFilter = card.dataset.filter;
  await fetchAllData();
  setActivePage("bookings");
});

revenueCards?.addEventListener("click", async (event) => {
  const card = event.target.closest("[data-booking-filter]");
  if (!card) return;
  state.bookingFilter = card.dataset.bookingFilter;
  await fetchAllData();
  setActivePage("bookings");
});

document.querySelector(".room-status-metrics")?.addEventListener("click", (event) => {
  const card = event.target.closest("[data-room-filter]");
  if (!card) return;
  state.housekeepingFilter = card.dataset.roomFilter || "";
  housekeepingPanel?.classList.remove("hidden");
  if (housekeepingToggleBtn) housekeepingToggleBtn.textContent = "Hide Housekeeping";
  renderDirtyRooms();
  housekeepingPanel?.scrollIntoView({ behavior: "smooth", block: "start" });
});

[arrivingCount, departingCount, stayoversCount].forEach((element) => {
  element?.parentElement?.addEventListener("click", async () => {
    if (element === arrivingCount) state.bookingFilter = "arrivals";
    if (element === departingCount) state.bookingFilter = "departures";
    if (element === stayoversCount) state.bookingFilter = "stayovers";
    await fetchAllData();
    setActivePage("bookings");
  });
});

bookingTableBody?.addEventListener("click", async (event) => {
  const openBtn = event.target.closest(".open-btn");
  const checkInBtn = event.target.closest(".checkin-btn");
  const checkOutBtn = event.target.closest(".checkout-btn");

  if (openBtn) {
    openReservationPage(Number(openBtn.dataset.id));
    return;
  }

  if (checkInBtn) {
    try {
      await checkInBooking(checkInBtn.dataset.id);
      await fetchAllData();
      openReservationPage(Number(checkInBtn.dataset.id));
      const booking = getBookingById(checkInBtn.dataset.id);
      if (booking && Number(booking.estimated_balance || 0) > 0) {
        showFlash(`Guest checked in successfully. Remaining balance: ${toCurrency(booking.estimated_balance)}.`, "success");
      } else {
        showFlash("Guest checked in successfully.", "success");
      }
    } catch (error) {
      showFlash(error.message, "error");
    }
    return;
  }

  if (checkOutBtn) {
    const booking = getBookingById(checkOutBtn.dataset.id);
    if (booking && Number(booking.estimated_balance || 0) > 0) {
      openFolioPaymentForBooking(booking);
      showFlash(`Collect the remaining balance first: ${toCurrency(booking.estimated_balance)}.`, "error");
      return;
    }
    try {
      await api(`/api/bookings/${checkOutBtn.dataset.id}/checkout`, { method: "POST" });
      await fetchAllData();
      showFlash("Guest checked out successfully.", "success");
    } catch (error) {
      showFlash(error.message, "error");
    }
    return;
  }
});

dirtyRoomsList?.addEventListener("click", async (event) => {
  const button = event.target.closest(".room-status-save-btn");
  if (!button) return;
  const select = dirtyRoomsList.querySelector(`.room-status-select[data-room-no="${button.dataset.roomNo}"]`);
  if (!(select instanceof HTMLSelectElement)) return;
  try {
    await api(`/api/rooms/${button.dataset.roomNo}/status`, {
      method: "POST",
      body: { status: select.value }
    });
    await fetchAllData();
    showFlash(`Room ${button.dataset.roomNo} updated to ${select.value}.`, "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});

housekeepingToggleBtn?.addEventListener("click", () => {
  housekeepingPanel?.classList.toggle("hidden");
  if (!housekeepingPanel?.classList.contains("hidden")) {
    state.housekeepingFilter = "";
    renderDirtyRooms();
    housekeepingPanel.scrollIntoView({ behavior: "smooth", block: "start" });
    housekeepingToggleBtn.textContent = "Hide Housekeeping";
  } else {
    housekeepingToggleBtn.textContent = "Housekeeping List";
  }
});

housekeepingClearBtn?.addEventListener("click", () => {
  state.housekeepingFilter = "";
  renderDirtyRooms();
});

stayEditForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFlash();
  const booking = getBookingById(state.selectedReservationId);
  if (!booking) {
    showFlash("Reservation not found.", "error");
    return;
  }
  try {
    await api(`/api/bookings/${booking.id}/update`, {
      method: "POST",
      body: {
        checkInDate: editCheckInDate.value,
        checkOutDate: editCheckOutDate.value
      }
    });
    await fetchAllData();
    openReservationPage(booking.id);
    showFlash("Stay information updated.", "success");
  } catch (error) {
    showFlash(error.message, "error");
  }
});

roomEditForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFlash();
  const booking = getBookingById(state.selectedReservationId);
  if (!booking) {
    showFlash("Reservation not found.", "error");
    return;
  }
  try {
    await api(`/api/bookings/${booking.id}/update`, {
      method: "POST",
      body: {
        roomType: editRoomType.value,
        roomNo: editRoomNo.value.trim()
      }
    });
    await fetchAllData();
    openReservationPage(booking.id);
    showFlash("Room information updated.", "success");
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
  } catch (_ignored) {
    showLogin();
  }
}

bootstrap();
