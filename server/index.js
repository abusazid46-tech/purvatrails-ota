import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  initialStays,
  initialCabs,
  initialPackages,
  flightRoutesCatalog,
  initialBookings,
} from './data.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = process.env.VERCEL
  ? path.join('/tmp', 'purvatrails-db.json')
  : path.join(__dirname, 'db.json');

const app = express();
app.use(express.json());

// SSE connected clients for real-time cross-panel sync
const sseClients = new Set();

function loadState() {
  if (fs.existsSync(DB_PATH)) {
    try {
      return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
    } catch {
      // Fall back to defaults if corrupted
    }
  }
  const fresh = createDefaultState();
  fs.writeFileSync(DB_PATH, JSON.stringify(fresh, null, 2));
  return fresh;
}

function createDefaultState() {
  return {
    stays: structuredClone(initialStays),
    cabs: structuredClone(initialCabs),
    packages: structuredClone(initialPackages),
    bookings: structuredClone(initialBookings),
    syncLogs: [
      {
        id: 'log-1',
        ts: new Date().toISOString(),
        source: 'AxisRooms API',
        message: 'Synced 6 rooms for Zemithang Heritage Stone Lodge (Tawang)',
      },
      {
        id: 'log-2',
        ts: new Date().toISOString(),
        source: 'TripJack LCC',
        message: 'Live fare cache refreshed for GAU, IXB, SHL, DIB, DMU sectors',
      },
    ],
  };
}

let state = loadState();

function persistAndBroadcast(eventType, summaryMessage, source = 'Realtime Engine') {
  if (summaryMessage) {
    state.syncLogs.unshift({
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ts: new Date().toISOString(),
      source,
      message: summaryMessage,
    });
    state.syncLogs = state.syncLogs.slice(0, 25);
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(state, null, 2));
  const payload = JSON.stringify({ type: eventType, state });
  for (const res of sseClients) {
    res.write(`data: ${payload}\n\n`);
  }
}

// SSE endpoint
app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  res.write(`data: ${JSON.stringify({ type: 'INIT', state })}\n\n`);
  sseClients.add(res);

  const heartbeat = setInterval(() => {
    res.write(': ping\n\n');
  }, 20000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  });
});

app.get('/api/state', (_req, res) => {
  res.json(state);
});

app.post('/api/reset', (_req, res) => {
  state = createDefaultState();
  persistAndBroadcast('RESET', 'Demo state reset to factory defaults', 'System');
  res.json({ ok: true, state });
});

// Hotel / Homestay Partner Panel Endpoints
app.patch('/api/stays/:id', (req, res) => {
  const stay = state.stays.find((s) => s.id === req.params.id);
  if (!stay) return res.status(404).json({ error: 'Stay not found' });

  const { isOpen, pricePerNight, availableRooms } = req.body;
  if (typeof isOpen === 'boolean') stay.isOpen = isOpen;
  if (typeof pricePerNight === 'number' && pricePerNight >= 500) {
    stay.pricePerNight = Math.round(pricePerNight);
  }
  if (typeof availableRooms === 'number' && availableRooms >= 0) {
    stay.availableRooms = Math.min(stay.totalRooms, Math.max(0, Math.round(availableRooms)));
  }

  persistAndBroadcast(
    'STAY_UPDATED',
    `${stay.name} updated: ${stay.isOpen ? 'OPEN' : 'BLOCKED'}, ₹${stay.pricePerNight}/nt, ${stay.availableRooms} rooms free`,
    'Stay Partner Panel'
  );
  res.json({ ok: true, stay, state });
});

// Cab / Travel Agent Partner Panel Endpoints
app.patch('/api/cabs/:id', (req, res) => {
  const cab = state.cabs.find((c) => c.id === req.params.id);
  if (!cab) return res.status(404).json({ error: 'Cab not found' });

  const { isOnline, pricePerDay, availableUnits } = req.body;
  if (typeof isOnline === 'boolean') cab.isOnline = isOnline;
  if (typeof pricePerDay === 'number' && pricePerDay >= 1000) {
    cab.pricePerDay = Math.round(pricePerDay);
  }
  if (typeof availableUnits === 'number' && availableUnits >= 0) {
    cab.availableUnits = Math.max(0, Math.round(availableUnits));
  }

  persistAndBroadcast(
    'CAB_UPDATED',
    `${cab.vehicleName} (${cab.hub}): ${cab.isOnline ? 'ONLINE' : 'OFFLINE'}, ₹${cab.pricePerDay}/day, ${cab.availableUnits} units`,
    'Cab Operator Panel'
  );
  res.json({ ok: true, cab, state });
});

// Create Booking (from Consumer Stays, Cabs, Packages, AI Trip Planner, or B2B Agent)
app.post('/api/bookings', (req, res) => {
  const {
    kind,
    customerName,
    customerPhone,
    travelers = 2,
    startDate,
    endDate,
    stayId,
    roomsBooked = 1,
    cabId,
    flightCode = null,
    totalAmount,
    channel = 'Consumer Portal',
  } = req.body;

  if (!customerName) {
    return res.status(400).json({ error: 'Traveler name is required' });
  }

  let stay = null;
  if (stayId) {
    stay = state.stays.find((s) => s.id === stayId);
    if (!stay) return res.status(404).json({ error: 'Selected stay not found' });
    if (!stay.isOpen || stay.availableRooms < roomsBooked) {
      return res.status(409).json({
        error: `Real-time sync blocked booking: ${stay.name} has ${stay.isOpen ? stay.availableRooms : 0} room(s) available.`,
      });
    }
  }

  let cab = null;
  if (cabId) {
    cab = state.cabs.find((c) => c.id === cabId);
    if (!cab) return res.status(404).json({ error: 'Selected cab not found' });
    if (!cab.isOnline || cab.availableUnits < 1) {
      return res.status(409).json({
        error: `Real-time sync blocked booking: ${cab.vehicleName} is currently offline or fully booked.`,
      });
    }
  }

  // Atomic inventory deduction
  if (stay) stay.availableRooms -= roomsBooked;
  if (cab) cab.availableUnits -= 1;

  const permitNeeded = stay?.permitRequired || false;
  const booking = {
    id: `BK-NE-${Math.floor(1000 + Math.random() * 9000)}`,
    kind: kind || (stay && cab ? 'Trip Bundle' : stay ? 'Stay Only' : 'Cab Circuit'),
    customerName,
    customerPhone: customerPhone || '+91 98000 00000',
    travelers: Number(travelers),
    startDate: startDate || '2026-12-24',
    endDate: endDate || '2026-12-28',
    stayId: stay ? stay.id : null,
    stayName: stay ? stay.name : null,
    roomsBooked: stay ? Number(roomsBooked) : 0,
    cabId: cab ? cab.id : null,
    cabName: cab ? cab.vehicleName : null,
    assignedDriver: null,
    flightCode,
    totalAmount: Number(totalAmount) || 15000,
    stayStatus: stay ? 'Pending Host Ack' : 'N/A',
    cabStatus: cab ? 'Awaiting Driver' : 'N/A',
    channel,
    permitStatus: permitNeeded ? 'ILP/PAP Auto-Queued' : 'Not Required',
    createdAt: new Date().toISOString(),
  };

  state.bookings.unshift(booking);
  persistAndBroadcast(
    'BOOKING_CREATED',
    `New ${booking.kind} (${booking.id}) by ${booking.customerName} synced to Partner Panels & WhatsApp Queue`,
    channel
  );
  res.status(201).json({ ok: true, booking, state });
});

// Partner actions on booking (Host Confirm/Reject, Cab Driver Assign/Status)
app.patch('/api/bookings/:id', (req, res) => {
  const booking = state.bookings.find((b) => b.id === req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  const { stayStatus, cabStatus, assignedDriver, actor = 'Partner Panel' } = req.body;

  // Restore inventory if rejected/cancelled
  if (stayStatus === 'Declined' && booking.stayStatus !== 'Declined' && booking.stayId) {
    const stay = state.stays.find((s) => s.id === booking.stayId);
    if (stay) stay.availableRooms = Math.min(stay.totalRooms, stay.availableRooms + booking.roomsBooked);
  }
  if (cabStatus === 'Cancelled' && booking.cabStatus !== 'Cancelled' && booking.cabId) {
    const cab = state.cabs.find((c) => c.id === booking.cabId);
    if (cab) cab.availableUnits += 1;
  }

  if (stayStatus) booking.stayStatus = stayStatus;
  if (cabStatus) booking.cabStatus = cabStatus;
  if (assignedDriver !== undefined) booking.assignedDriver = assignedDriver;

  persistAndBroadcast(
    'BOOKING_UPDATED',
    `Booking ${booking.id} updated → Stay: ${booking.stayStatus}, Cab: ${booking.cabStatus}${booking.assignedDriver ? ` (${booking.assignedDriver})` : ''}`,
    actor
  );
  res.json({ ok: true, booking, state });
});

// AI Northeast Trip Planner Engine (Grounded in Live Inventory + Northeast Route Logic)
app.post('/api/ai-plan', (req, res) => {
  const {
    circuit = 'meghalaya',
    days = 5,
    travelers = 2,
    tier = 'Boutique',
    originCity = 'DEL',
    month = 'December',
  } = req.body;

  const numDays = Math.max(3, Math.min(8, Number(days)));
  const numTravelers = Math.max(1, Math.min(12, Number(travelers)));
  const roomsNeeded = Math.ceil(numTravelers / 2);

  const circuitBlueprints = {
    meghalaya: {
      title: 'Meghalaya Living Roots, Canyons & Crystal Rivers',
      hubCode: 'GAU',
      hubName: 'Guwahati Airport (GAU)',
      stayId: 'stay-cherrapunji-1',
      cabId: numTravelers > 4 ? 'cab-gau-innova' : 'cab-gau-dzire',
      permitAdvisory: 'No ILP needed. Carry valid Govt ID for Dawki Indo-Bangladesh border checkpost.',
      weatherAdvisory: `${month}: Cool misty mornings (8–16°C); waterfalls flow moderate in winter, peak in Jul–Oct.`,
      dayTemplates: [
        { title: 'Arrival GAU → Umiam Lake → Shillong Police Bazar', drive: '3h 15m (105 km)', spot: 'Umiam Lake & Ward’s Lake' },
        { title: 'Shillong → Laitlum Grand Canyon → Sohra (Cherrapunji)', drive: '2h 30m (68 km)', spot: 'Laitlum Canyon & Nohkalikai Falls' },
        { title: 'Nongriat Double Decker Living Root Bridge Trek', drive: '45m + 3,500 steps', spot: 'Double Decker Bridge & Rainbow Falls' },
        { title: 'Sohra → Mawlynnong Cleanest Village → Dawki Umngot Boating', drive: '3h 00m (85 km)', spot: 'Umngot Crystal River & Shnongpdeng' },
        { title: 'Shillong → Kamakhya Temple / Brahmaputra Sunset → GAU Departure', drive: '3h 30m (115 km)', spot: 'Kamakhya Darshan & Departure' },
      ],
    },
    tawang: {
      title: 'Arunachal High-Pass Expedition: Dirang, Sela & Tawang',
      hubCode: 'GAU',
      hubName: 'Guwahati Airport (GAU)',
      stayId: 'stay-tawang-1',
      cabId: 'cab-gau-innova',
      permitAdvisory: 'Arunachal Inner Line Permit (ILP) Mandatory — PurvaTrails auto-files e-ILP + Bum La Army Permit.',
      weatherAdvisory: `${month}: Expect sub-zero temperatures at Sela Pass (13,700 ft); snow-chain SUV driver assigned.`,
      dayTemplates: [
        { title: 'Guwahati Arrival → Nameri / Bhalukpong Foothills', drive: '4h 30m (215 km)', spot: 'Jia Bhoroli River & Arunachal Gate' },
        { title: 'Bhalukpong → Bomdila Monastery → Sangti Valley (Dirang)', drive: '5h 30m (175 km)', spot: 'Sangti Valley & Sheep Farm' },
        { title: 'Dirang → Sela Pass (13,700 ft) → Jaswant Garh → Tawang', drive: '5h 45m (140 km)', spot: 'Sela Lake & Nuranang Waterfall' },
        { title: 'Tawang Monastery → Bum La Pass → Madhuri (Sangetsar) Lake', drive: '4h 30m local 4x4', spot: 'Indo-China Border & Tawang Gompa' },
        { title: 'Tawang → Bomdila Viewpoint Return Descent', drive: '6h 00m (180 km)', spot: 'Bomdila Upper Gompa' },
        { title: 'Bomdila → Guwahati Departure', drive: '6h 30m (260 km)', spot: 'Brahmaputra Sunset Cruise' },
      ],
    },
    kaziranga: {
      title: 'Assam Rhino Safari & Majuli Living Heritage Trail',
      hubCode: 'GAU',
      hubName: 'Guwahati Airport (GAU)',
      stayId: 'stay-kaziranga-1',
      cabId: 'cab-gau-innova',
      permitAdvisory: 'No ILP needed. Kaziranga Jeep Safari permits are pre-reserved 15 days ahead.',
      weatherAdvisory: `${month}: Peak wildlife visibility in Kaziranga (Park open Nov–Apr). Pleasant 12–23°C.`,
      dayTemplates: [
        { title: 'GAU → Kaziranga National Park (Kohora Range)', drive: '4h 15m (195 km)', spot: 'Orchid & Biodiversity Park' },
        { title: 'Dawn Elephant/Jeep Safari (Western & Central Range)', drive: '2 Safari Slots', spot: 'One-Horned Rhino & Swamp Deer' },
        { title: 'Kaziranga → Nimati Ghat Ferry → Majuli River Island', drive: '3h + 1h Ferry', spot: 'Brahmaputra Sunset & Chang Ghar' },
        { title: 'Majuli Satras, Mask-Making & Mishing Tribal Village', drive: 'Local Island Loop', spot: 'Samaguri & Kamalabari Satra' },
        { title: 'Majuli → Jorhat / Guwahati Return', drive: '1h Ferry + Flight/Drive', spot: 'Tea Estate Heritage Tour' },
      ],
    },
    sikkim: {
      title: 'North Sikkim Alpine Snow, Tsomgo & Lachung Valley',
      hubCode: 'IXB',
      hubName: 'Bagdogra Airport (IXB)',
      stayId: 'stay-gangtok-1',
      cabId: 'cab-ixb-bolero',
      permitAdvisory: 'Protected Area Permit (PAP) required for Lachung, Yumthang & Tsomgo — Aadhaar/Passport + 2 photos synced.',
      weatherAdvisory: `${month}: Crisp mountain air; Zero Point & Nathula may experience fresh snowfall.`,
      dayTemplates: [
        { title: 'Bagdogra (IXB) → Teesta Gorge → Gangtok MG Marg', drive: '4h 30m (125 km)', spot: 'Teesta River & MG Marg' },
        { title: 'Gangtok → Tsomgo Glacial Lake → Baba Mandir', drive: '3h 30m roundtrip', spot: 'Tsomgo Lake (12,313 ft)' },
        { title: 'Gangtok → Seven Sisters Falls → Lachung Alpine Village', drive: '5h 30m (118 km)', spot: 'Naga Waterfall & Lachung Chu' },
        { title: 'Lachung → Yumthang Valley → Zero Point → Return Gangtok', drive: '6h 30m (145 km)', spot: 'Yumthang Snow Valley' },
        { title: 'Gangtok Monastery Circuit → Bagdogra Departure', drive: '4h 30m (125 km)', spot: 'Rumtek Monastery & IXB Drop' },
      ],
    },
    nagaland: {
      title: 'Nagaland Heritage Villages, Dzükou & Kohima Ridge',
      hubCode: 'DMU',
      hubName: 'Dimapur Airport (DMU)',
      stayId: 'stay-kohima-1',
      cabId: numTravelers > 5 ? 'cab-dmu-tempo' : 'cab-gau-innova',
      permitAdvisory: 'Nagaland ILP Mandatory for domestic tourists — auto-generated in 24 hrs via PurvaTrails desk.',
      weatherAdvisory: `${month}: Ideal dry trekking weather for Dzükou Valley & Angami villages.`,
      dayTemplates: [
        { title: 'Dimapur (DMU) → Kohima War Cemetery & Kisama Heritage', drive: '2h 45m (74 km)', spot: 'Kisama Heritage Village' },
        { title: 'Khonoma Asia’s First Green Village & Angami Terraces', drive: '1h 00m (20 km)', spot: 'Khonoma Fort & Community Reserve' },
        { title: 'Dzükou Valley Ridge Day Hike / Base Camp', drive: '45m + 4h Trek', spot: 'Dzükou Bamboo Valley' },
        { title: 'Kohima Local Market → Dimapur Departure', drive: '3h 00m (75 km)', spot: 'Mao Market & DMU Drop' },
      ],
    },
  };

  const bp = circuitBlueprints[circuit] || circuitBlueprints.meghalaya;
  const stay = state.stays.find((s) => s.id === bp.stayId) || state.stays[0];
  const cab = state.cabs.find((c) => c.id === bp.cabId) || state.cabs[0];
  const matchingFlight =
    flightRoutesCatalog.find((f) => f.from === originCity && f.to === bp.hubCode) ||
    flightRoutesCatalog.find((f) => f.to === bp.hubCode) ||
    flightRoutesCatalog[0];

  const daysList = Array.from({ length: numDays }, (_, idx) => {
    const tpl = bp.dayTemplates[idx % bp.dayTemplates.length];
    return {
      day: idx + 1,
      title: tpl.title,
      drive: tpl.drive,
      highlight: tpl.spot,
      stayAssigned: idx === numDays - 1 ? 'Departure Day' : stay.name,
    };
  });

  const tierMultiplier = tier === 'Luxury' ? 1.35 : tier === 'Budget Homestay' ? 0.85 : 1;
  const nights = Math.max(1, numDays - 1);
  const stayCost = Math.round(stay.pricePerNight * tierMultiplier * roomsNeeded * nights);
  const cabCost = cab.pricePerDay * numDays;
  const flightCost = matchingFlight.baseFare * numTravelers;
  const permitFee = stay.permitRequired ? 650 * numTravelers : 0;
  const totalBundle = stayCost + cabCost + flightCost + permitFee;

  res.json({
    plan: {
      title: bp.title,
      circuit,
      days: numDays,
      travelers: numTravelers,
      roomsNeeded,
      tier,
      hubCode: bp.hubCode,
      hubName: bp.hubName,
      permitAdvisory: bp.permitAdvisory,
      weatherAdvisory: bp.weatherAdvisory,
      daysList,
      liveStay: stay,
      liveCab: cab,
      liveFlight: matchingFlight,
      pricing: {
        stayCost,
        cabCost,
        flightCost,
        permitFee,
        totalBundle,
        perPerson: Math.round(totalBundle / numTravelers),
      },
    },
  });
});

// Flight API Simulation (Search → Reprice → PNR)
app.get('/api/flights/search', (req, res) => {
  const { from, to } = req.query;
  const results = flightRoutesCatalog.filter((f) => {
    const matchFrom = !from || from === 'ALL' || f.from === from;
    const matchTo = !to || to === 'ALL' || f.to === to;
    return matchFrom && matchTo;
  });
  res.json({ flights: results });
});

app.post('/api/flights/reprice', (req, res) => {
  const { flightId, travelers = 1, fareClass = 'Saver' } = req.body;
  const flight = flightRoutesCatalog.find((f) => f.id === flightId);
  if (!flight) return res.status(404).json({ error: 'Flight not found' });

  const classAddon = fareClass === 'Flexi Plus' ? 950 : 0;
  const convenienceFee = 299;
  const unitFare = flight.baseFare + classAddon;
  const total = unitFare * Number(travelers) + convenienceFee;

  res.json({
    repriced: true,
    fareToken: `TJK-${Date.now().toString().slice(-6)}`,
    unitFare,
    convenienceFee,
    total,
    validForSeconds: 600,
    flight,
  });
});

app.post('/api/flights/book', (req, res) => {
  const { flightId, passengerName, travelers = 1, totalAmount } = req.body;
  const flight = flightRoutesCatalog.find((f) => f.id === flightId);
  if (!flight) return res.status(404).json({ error: 'Flight not found' });

  const pnr = `PT${flight.code.replace('-', '').slice(0, 2)}${Math.floor(1000 + Math.random() * 8999)}`;
  const booking = {
    id: `BK-FLT-${Math.floor(1000 + Math.random() * 9000)}`,
    kind: 'Flight Ticket',
    customerName: passengerName || 'Guest Traveler',
    customerPhone: '+91 98100 11223',
    travelers: Number(travelers),
    startDate: '2026-12-22',
    endDate: '2026-12-22',
    stayId: null,
    stayName: null,
    roomsBooked: 0,
    cabId: null,
    cabName: null,
    assignedDriver: null,
    flightCode: `${flight.code} (${flight.from} → ${flight.to}) • PNR: ${pnr}`,
    totalAmount: Number(totalAmount),
    stayStatus: 'N/A',
    cabStatus: 'N/A',
    channel: `Consumer Flights (${flight.provider})`,
    permitStatus: 'E-Ticket Issued',
    createdAt: new Date().toISOString(),
  };

  state.bookings.unshift(booking);
  persistAndBroadcast(
    'FLIGHT_BOOKED',
    `Flight ${flight.code} (${flight.from}→${flight.to}) ticketed • PNR ${pnr} via ${flight.provider}`,
    'Flight Engine'
  );
  res.status(201).json({ ok: true, pnr, booking, state });
});

// Serve built frontend if available (local Node mode)
if (!process.env.VERCEL) {
  const distDir = path.join(__dirname, '..', 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = process.env.PORT || 4000;
  app.listen(PORT, () => {
    console.log(`PurvaTrails Real-Time Server running on http://localhost:${PORT}`);
  });
}

export default app;
