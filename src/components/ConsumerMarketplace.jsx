import { useState, useEffect } from 'react';
import {
  MapPin,
  Star,
  ShieldAlert,
  CheckCircle2,
  Car,
  Plane,
  Package,
  Hotel,
  RefreshCw,
  Ticket,
  Luggage,
  Sparkles,
  Users,
  ShieldCheck,
} from 'lucide-react';

function getAirlineStyle(airline) {
  if (airline.includes('IndiGo')) return 'bg-indigo-600 text-white';
  if (airline.includes('Express')) return 'bg-orange-600 text-white';
  if (airline.includes('Akasa')) return 'bg-purple-700 text-white';
  return 'bg-rose-700 text-white';
}

export default function ConsumerMarketplace({
  activeTab,
  stays,
  cabs,
  packages,
  onCreateBooking,
  onFlightBooked,
  stateFilterPreset,
}) {
  const [guestName, setGuestName] = useState('Aarav Mehta');
  const [stayFilter, setStayFilter] = useState(stateFilterPreset || 'All');

  // Flight state
  const [fromHub, setFromHub] = useState('ALL');
  const [toHub, setToHub] = useState('ALL');
  const [flights, setFlights] = useState([]);
  const [repriceData, setRepriceData] = useState(null);
  const [fareClass, setFareClass] = useState('Saver');
  const [flightPax, setFlightPax] = useState(1);
  const [issuedPnr, setIssuedPnr] = useState(null);

  useEffect(() => {
    if (stateFilterPreset) setStayFilter(stateFilterPreset);
  }, [stateFilterPreset]);

  useEffect(() => {
    if (activeTab === 'flights') {
      searchFlights();
    }
  }, [activeTab, fromHub, toHub]);

  async function searchFlights() {
    const params = new URLSearchParams();
    if (fromHub !== 'ALL') params.set('from', fromHub);
    if (toHub !== 'ALL') params.set('to', toHub);
    const res = await fetch(`/api/flights/search?${params.toString()}`);
    const data = await res.json();
    setFlights(data.flights || []);
  }

  async function handleReprice(flightId) {
    setIssuedPnr(null);
    const res = await fetch('/api/flights/reprice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ flightId, travelers: flightPax, fareClass }),
    });
    const data = await res.json();
    setRepriceData(data);
  }

  async function handleConfirmFlight() {
    if (!repriceData) return;
    const res = await fetch('/api/flights/book', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        flightId: repriceData.flight.id,
        passengerName: guestName,
        travelers: flightPax,
        totalAmount: repriceData.total,
      }),
    });
    const data = await res.json();
    if (data.ok) {
      setIssuedPnr({ pnr: data.pnr, flight: repriceData.flight, total: repriceData.total });
      setRepriceData(null);
      if (onFlightBooked) onFlightBooked(data.pnr, data.state);
    }
  }

  if (activeTab === 'packages') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-orange-600">
              Handcrafted Circuits
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900">
              Northeast Holiday Packages
            </h2>
            <p className="text-sm text-slate-500">
              Fixed-price &amp; customizable itineraries backed by real-time homestay &amp; hill cab inventory.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-1.5 shadow-sm">
            <Users className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-semibold text-slate-500">Booking For:</span>
            <input
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              className="text-sm font-bold text-slate-900 focus:outline-none w-32"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {packages.map((pkg) => {
            const linkedStay = stays.find((s) => s.id === pkg.linkedStayId);
            const linkedCab = cabs.find((c) => c.id === pkg.linkedCabId);
            const ready =
              linkedStay?.isOpen &&
              linkedStay?.availableRooms > 0 &&
              linkedCab?.isOnline &&
              linkedCab?.availableUnits > 0;
            const rackRate = Math.round(pkg.basePricePerPerson * 1.18);

            return (
              <div
                key={pkg.id}
                className="group rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col"
              >
                <div className="relative h-56 bg-slate-200 overflow-hidden">
                  <img
                    src={pkg.image}
                    alt={pkg.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                  <span className="absolute top-3 left-3 rounded-lg bg-slate-950/85 backdrop-blur text-white text-xs font-bold px-3 py-1">
                    {pkg.duration}
                  </span>
                  <span className="absolute top-3 right-3 rounded-lg bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xs font-extrabold px-3 py-1 shadow">
                    {pkg.badge}
                  </span>
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white">
                    <span className="text-xs font-semibold inline-flex items-center gap-1 bg-white/15 backdrop-blur px-2.5 py-1 rounded-full">
                      <MapPin className="w-3.5 h-3.5 text-amber-300" /> {pkg.startHub}
                    </span>
                    <span className="text-xs font-semibold bg-emerald-600/90 px-2.5 py-1 rounded-full">
                      Best: {pkg.seasonBest}
                    </span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="text-lg font-extrabold text-slate-900 leading-snug">{pkg.title}</h3>

                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    <span className="text-[11px] font-semibold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md">
                      Boutique Stays
                    </span>
                    <span className="text-[11px] font-semibold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md">
                      Private Hill Cab
                    </span>
                    <span className="text-[11px] font-semibold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md">
                      Breakfast Included
                    </span>
                    {pkg.permitNeeded && (
                      <span className="text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-md">
                        ILP / Permit Handled
                      </span>
                    )}
                  </div>

                  <ul className="mt-3.5 space-y-1.5 text-xs text-slate-600 flex-1">
                    {pkg.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs line-through text-slate-400">
                          ₹{rackRate.toLocaleString('en-IN')}
                        </span>
                        <span className="text-[10px] font-extrabold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                          15% OFF
                        </span>
                      </div>
                      <div className="text-2xl font-extrabold text-slate-900">
                        ₹{pkg.basePricePerPerson.toLocaleString('en-IN')}
                        <span className="text-xs font-medium text-slate-500"> /person</span>
                      </div>
                    </div>
                    <button
                      disabled={!ready}
                      onClick={() =>
                        onCreateBooking({
                          kind: 'Tour Package',
                          customerName: guestName,
                          travelers: 2,
                          startDate: '2026-12-26',
                          endDate: '2026-12-31',
                          stayId: pkg.linkedStayId,
                          roomsBooked: 1,
                          cabId: pkg.linkedCabId,
                          totalAmount: pkg.basePricePerPerson * 2,
                          channel: 'Tour Packages',
                        })
                      }
                      className="rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 disabled:from-slate-300 disabled:to-slate-300 text-white text-sm font-extrabold px-5 py-3 shadow-md shadow-orange-500/20 transition cursor-pointer"
                    >
                      {ready ? 'Book Package' : 'Sold Out'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (activeTab === 'stays') {
    const states = ['All', ...new Set(stays.map((s) => s.state))];
    const filtered = stayFilter === 'All' ? stays : stays.filter((s) => s.state === stayFilter);

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              Verified Northeast Properties
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900">
              Hotels, Homestays &amp; Eco-Lodges
            </h2>
            <p className="text-sm text-slate-500">
              Instant confirmation with real-time room inventory synced straight from property hosts.
            </p>
          </div>
          <div className="flex items-center overflow-x-auto no-scrollbar gap-1.5 w-full sm:w-auto pb-1">
            {states.map((st) => (
              <button
                key={st}
                onClick={() => setStayFilter(st)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  stayFilter === st
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((stay) => {
            const bookable = stay.isOpen && stay.availableRooms > 0;
            const mrp = Math.round(stay.pricePerNight * 1.22);
            const tax = Math.round(stay.pricePerNight * 0.12);

            return (
              <div
                key={stay.id}
                className={`group rounded-2xl bg-white border overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col ${
                  bookable ? 'border-slate-200' : 'border-rose-200 opacity-80'
                }`}
              >
                <div className="relative h-48 bg-slate-200 overflow-hidden">
                  <img
                    src={stay.image}
                    alt={stay.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <span className="absolute top-3 left-3 rounded-lg bg-white/95 backdrop-blur text-slate-900 text-[11px] font-extrabold px-2.5 py-1 shadow-sm">
                    {stay.type}
                  </span>
                  <span
                    className={`absolute top-3 right-3 rounded-lg text-[11px] font-extrabold px-2.5 py-1 shadow-sm ${
                      !bookable
                        ? 'bg-rose-600 text-white'
                        : stay.availableRooms <= 3
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {!bookable
                      ? 'Sold Out'
                      : stay.availableRooms <= 3
                      ? `Only ${stay.availableRooms} rooms left!`
                      : `${stay.availableRooms} rooms available`}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600" /> {stay.location}, {stay.state}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-700 text-white text-xs font-extrabold px-2 py-0.5">
                        {stay.rating} <Star className="w-3 h-3 fill-white" />
                      </span>
                      <span className="text-[11px] text-slate-400">({stay.reviews})</span>
                    </div>
                  </div>

                  <h3 className="font-extrabold text-base text-slate-900">{stay.name}</h3>
                  <div className="text-[11px] text-emerald-700 font-semibold mt-1 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Live Sync: {stay.syncSource}
                  </div>

                  {stay.permitRequired && (
                    <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1">
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-600" /> {stay.permitNote}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5 mt-3 mb-4">
                    {stay.amenities.map((a) => (
                      <span
                        key={a}
                        className="text-[11px] bg-slate-100 text-slate-700 font-medium px-2 py-0.5 rounded-md"
                      >
                        {a}
                      </span>
                    ))}
                  </div>

                  <div className="mt-auto pt-3 border-t border-slate-100 flex items-end justify-between">
                    <div>
                      <span className="text-xs line-through text-slate-400">
                        ₹{mrp.toLocaleString('en-IN')}
                      </span>
                      <div className="text-xl font-extrabold text-slate-900 leading-none mt-0.5">
                        ₹{stay.pricePerNight.toLocaleString('en-IN')}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        + ₹{tax} taxes &amp; fees / night
                      </div>
                    </div>
                    <button
                      disabled={!bookable}
                      onClick={() =>
                        onCreateBooking({
                          kind: 'Stay Booking',
                          customerName: guestName,
                          travelers: 2,
                          startDate: '2026-12-23',
                          endDate: '2026-12-25',
                          stayId: stay.id,
                          roomsBooked: 1,
                          totalAmount: (stay.pricePerNight + tax) * 2,
                          channel: 'Consumer Stays',
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-xs font-extrabold px-4 py-2.5 shadow-sm transition cursor-pointer"
                    >
                      <Hotel className="w-3.5 h-3.5" />
                      Reserve 2 Nights
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (activeTab === 'cabs') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-orange-600">
              Airport Transfers &amp; Hill Circuits
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900">
              Verified Northeast Hill Cabs
            </h2>
            <p className="text-sm text-slate-500">
              Experienced mountain drivers, fuel &amp; state entry permits included — synced live with fleet partners.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-1.5 shadow-sm">
            <Users className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-semibold text-slate-500">Passenger:</span>
            <input
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              className="text-sm font-bold text-slate-900 focus:outline-none w-32"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {cabs.map((cab) => {
            const bookable = cab.isOnline && cab.availableUnits > 0;
            return (
              <div
                key={cab.id}
                className={`rounded-2xl bg-white border p-5 shadow-sm hover:shadow-lg transition flex flex-col justify-between ${
                  bookable ? 'border-slate-200' : 'border-rose-200 opacity-75'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-600 shrink-0">
                        <Car className="w-6 h-6" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                          {cab.category} • Pickup: {cab.hub}
                        </span>
                        <h3 className="text-lg font-extrabold text-slate-900">{cab.vehicleName}</h3>
                      </div>
                    </div>
                    <span
                      className={`rounded-full text-xs font-extrabold px-3 py-1 ${
                        bookable ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {bookable ? `${cab.availableUnits} cabs ready` : 'Offline'}
                    </span>
                  </div>

                  <div className="mt-4 rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-1.5 text-xs text-slate-700">
                    <div>
                      <span className="font-bold text-slate-900">Circuits Covered:</span> {cab.routeCoverage}
                    </div>
                    <div>
                      <span className="font-bold text-slate-900">Permits:</span> {cab.permitSupport}
                    </div>
                    <div className="text-slate-500">
                      Fleet Operator: <strong className="text-slate-700">{cab.operatorName}</strong>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <div className="text-2xl font-extrabold text-slate-900">
                      ₹{cab.pricePerDay.toLocaleString('en-IN')}
                      <span className="text-xs font-medium text-slate-500"> /day</span>
                    </div>
                    <div className="text-[11px] text-emerald-700 font-semibold">
                      Includes driver allowance &amp; hill fuel
                    </div>
                  </div>
                  <button
                    disabled={!bookable}
                    onClick={() =>
                      onCreateBooking({
                        kind: 'Cab Circuit (4 Days)',
                        customerName: guestName,
                        travelers: 4,
                        startDate: '2026-12-25',
                        endDate: '2026-12-28',
                        cabId: cab.id,
                        totalAmount: cab.pricePerDay * 4,
                        channel: 'Consumer Cabs',
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-xs font-extrabold px-4 py-3 cursor-pointer transition"
                  >
                    <Car className="w-4 h-4" />
                    Book 4-Day Cab
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Flights Tab
  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-sky-700">
              TripJack &amp; TBO Live Air Inventory
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900">Flights to Northeast India</h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-sky-50 text-sky-800 border border-sky-200 px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" /> Zero Convenience Fee Offer
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">From</label>
            <select
              value={fromHub}
              onChange={(e) => setFromHub(e.target.value)}
              className="w-full bg-transparent text-sm font-bold text-slate-900 pt-0.5 focus:outline-none"
            >
              <option value="ALL">All Metro Cities</option>
              <option value="DEL">New Delhi (DEL)</option>
              <option value="BLR">Bengaluru (BLR)</option>
              <option value="CCU">Kolkata (CCU)</option>
              <option value="BOM">Mumbai (BOM)</option>
            </select>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">To Northeast</label>
            <select
              value={toHub}
              onChange={(e) => setToHub(e.target.value)}
              className="w-full bg-transparent text-sm font-bold text-slate-900 pt-0.5 focus:outline-none"
            >
              <option value="ALL">All NE Airports</option>
              <option value="GAU">Guwahati (GAU)</option>
              <option value="IXB">Bagdogra (IXB)</option>
              <option value="SHL">Shillong (SHL)</option>
              <option value="DIB">Dibrugarh (DIB)</option>
              <option value="DMU">Dimapur (DMU)</option>
            </select>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Fare &amp; Travelers</label>
            <div className="flex items-center gap-2 pt-0.5">
              <select
                value={fareClass}
                onChange={(e) => setFareClass(e.target.value)}
                className="flex-1 bg-transparent text-sm font-bold text-slate-900 focus:outline-none"
              >
                <option value="Saver">Saver</option>
                <option value="Flexi Plus">Flexi (+₹950)</option>
              </select>
              <input
                type="number"
                min={1}
                max={9}
                value={flightPax}
                onChange={(e) => setFlightPax(Number(e.target.value))}
                className="w-12 bg-white border border-slate-200 rounded-md px-1.5 py-0.5 text-sm font-bold text-center"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Passenger Name</label>
            <input
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              className="w-full bg-transparent text-sm font-bold text-slate-900 pt-0.5 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {issuedPnr && (
        <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-400 p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <Ticket className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-emerald-950">
                Flight Confirmed! PNR: <span className="font-mono bg-white px-2 py-0.5 rounded border border-emerald-300">{issuedPnr.pnr}</span>
              </div>
              <div className="text-xs text-emerald-800 mt-0.5">
                {issuedPnr.flight.airline} {issuedPnr.flight.code} ({issuedPnr.flight.from} → {issuedPnr.flight.to}) • Paid ₹{issuedPnr.total.toLocaleString('en-IN')}
              </div>
            </div>
          </div>
          <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
            E-Ticket Synced
          </span>
        </div>
      )}

      {repriceData && (
        <div className="rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-300 p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800">
              Live Fare Verified • Token {repriceData.fareToken}
            </div>
            <div className="font-extrabold text-slate-900 text-base mt-0.5">
              {repriceData.flight.airline} {repriceData.flight.code} • {repriceData.flight.fromCity} ({repriceData.flight.from}) → {repriceData.flight.toCity} ({repriceData.flight.to})
            </div>
            <div className="text-xs text-slate-600">
              {flightPax} Traveler(s) × ₹{repriceData.unitFare.toLocaleString('en-IN')} + ₹{repriceData.convenienceFee} gateway fee
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-[11px] text-slate-500 font-semibold">Final Locked Fare</div>
              <div className="text-2xl font-extrabold text-slate-900">₹{repriceData.total.toLocaleString('en-IN')}</div>
            </div>
            <button
              onClick={handleConfirmFlight}
              className="rounded-xl bg-gradient-to-r from-emerald-700 to-teal-700 hover:from-emerald-800 hover:to-teal-800 text-white font-extrabold text-sm px-5 py-3 shadow cursor-pointer"
            >
              Pay &amp; Issue PNR
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {flights.map((f) => (
          <div
            key={f.id}
            className="rounded-2xl bg-white border border-slate-200 hover:border-sky-300 hover:shadow-md p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition"
          >
            <div className="flex items-center justify-between md:justify-start gap-3.5 md:min-w-[210px]">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center font-extrabold text-xs shadow-sm ${getAirlineStyle(f.airline)}`}>
                  {f.code.split('-')[0]}
                </div>
                <div>
                  <div className="font-extrabold text-slate-900 text-sm">{f.airline}</div>
                  <div className="text-xs text-slate-500 font-medium">{f.code} • {f.provider}</div>
                </div>
              </div>
              <span className="md:hidden text-[11px] font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full">
                {f.seatsLeft} left
              </span>
            </div>

            <div className="flex items-center justify-between md:justify-center gap-4 sm:gap-6 text-center bg-slate-50 md:bg-transparent rounded-xl p-3 md:p-0">
              <div>
                <div className="text-base sm:text-lg font-extrabold text-slate-900">{f.dep}</div>
                <div className="text-xs font-bold text-slate-500">{f.from}</div>
              </div>

              <div className="flex flex-col items-center flex-1 md:flex-initial">
                <div className="text-[11px] font-semibold text-slate-500">{f.duration}</div>
                <div className="relative w-full max-w-[110px] sm:w-24 h-px bg-slate-300 my-1.5">
                  <Plane className="w-3.5 h-3.5 text-sky-600 absolute -top-1.5 left-1/2 -translate-x-1/2 bg-slate-50 md:bg-white px-0.5" />
                </div>
                <div className="text-[11px] font-bold text-emerald-700">{f.stops}</div>
              </div>

              <div>
                <div className="text-base sm:text-lg font-extrabold text-slate-900">{f.arr}</div>
                <div className="text-xs font-bold text-slate-500">{f.to}</div>
              </div>
            </div>

            <div className="hidden lg:flex items-center gap-1.5 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
              <Luggage className="w-3.5 h-3.5 text-slate-500" />
              {f.baggage}
            </div>

            <div className="flex items-center justify-between md:justify-end gap-4 pt-2 border-t border-slate-100 md:border-0 md:pt-0">
              <div className="md:text-right">
                <div className="text-xl font-extrabold text-slate-900">₹{f.baseFare.toLocaleString('en-IN')}</div>
                <div className="hidden md:block text-[11px] text-orange-600 font-bold">{f.seatsLeft} seats at this fare</div>
              </div>
              <button
                onClick={() => handleReprice(f.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-extrabold px-4 py-3 shadow-sm cursor-pointer transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Book Flight
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
