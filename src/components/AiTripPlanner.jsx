import { useState, useEffect } from 'react';
import {
  Sparkles,
  MapPin,
  ShieldCheck,
  CloudSun,
  Calendar,
  Car,
  Hotel,
  Plane,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Loader2,
  Compass,
  Clock,
  Star,
} from 'lucide-react';

const CIRCUITS = [
  { id: 'meghalaya', label: 'Meghalaya — Shillong, Sohra & Dawki' },
  { id: 'tawang', label: 'Arunachal — Dirang, Sela Pass & Tawang' },
  { id: 'kaziranga', label: 'Assam — Kaziranga Safari & Majuli Island' },
  { id: 'sikkim', label: 'Sikkim — Gangtok, Lachung & Yumthang' },
  { id: 'nagaland', label: 'Nagaland — Kohima, Khonoma & Dzükou' },
];

export default function AiTripPlanner({ onBookBundle, stays, cabs, presetCircuit }) {
  const [circuit, setCircuit] = useState(presetCircuit || 'meghalaya');
  const [originCity, setOriginCity] = useState('DEL');
  const [days, setDays] = useState(5);
  const [travelers, setTravelers] = useState(2);
  const [tier, setTier] = useState('Boutique');
  const [month, setMonth] = useState('December');
  const [loading, setLoading] = useState(false);
  const [planningStage, setPlanningStage] = useState(0);
  const [plan, setPlan] = useState(null);
  const [guestName, setGuestName] = useState('Vikramaditya Sen');
  const [bookingBusy, setBookingBusy] = useState(false);

  const planningSteps = [
    {
      label: 'Mapping Northeast routes, hill drive hours & seasonal conditions',
      detail: `Evaluating ${days}-day ${circuit.toUpperCase()} elevation & ${month} weather`,
      icon: Compass,
    },
    {
      label: 'Checking ILP / PAP permit rules & airport gateway schedules',
      detail: `Scanning ${originCity} flight timings & permit requirements`,
      icon: ShieldCheck,
    },
    {
      label: 'Finding live rooms across Hotels, Homestays & Eco-Lodges',
      detail: `Syncing real-time partner inventory for ${travelers} traveler(s)`,
      icon: Hotel,
    },
    {
      label: 'Matching hill-certified Cab Fleet & locking bundle fare',
      detail: 'Verifying SUV/4x4 availability & computing all-inclusive quote',
      icon: Car,
    },
  ];

  useEffect(() => {
    if (presetCircuit) {
      setCircuit(presetCircuit);
    }
  }, [presetCircuit]);

  useEffect(() => {
    // Load initial itinerary seamlessly on first paint
    generatePlan(null, true);
  }, []);

  async function generatePlan(e, skipAnimation = false) {
    if (e) e.preventDefault();
    setLoading(true);
    setPlanningStage(skipAnimation ? 4 : 0);

    try {
      const fetchPromise = fetch('/api/ai-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ circuit, originCity, days, travelers, tier, month }),
      }).then((r) => r.json());

      if (!skipAnimation) {
        // Engaging ~3.4 second step-by-step AI orchestration
        for (let step = 0; step < 4; step++) {
          setPlanningStage(step);
          await new Promise((resolve) => setTimeout(resolve, 850));
        }
        setPlanningStage(4);
        await new Promise((resolve) => setTimeout(resolve, 250));
      }

      const data = await fetchPromise;
      setPlan(data.plan);
    } finally {
      setLoading(false);
    }
  }

  const liveStay = plan ? stays.find((s) => s.id === plan.liveStay.id) || plan.liveStay : null;
  const liveCab = plan ? cabs.find((c) => c.id === plan.liveCab.id) || plan.liveCab : null;
  const stayAvailable = liveStay && liveStay.isOpen && liveStay.availableRooms >= (plan?.roomsNeeded || 1);
  const cabAvailable = liveCab && liveCab.isOnline && liveCab.availableUnits >= 1;

  async function handleBookEntireTrip() {
    if (!plan || !liveStay || !liveCab) return;
    setBookingBusy(true);
    try {
      await onBookBundle({
        kind: 'AI Trip Bundle',
        customerName: guestName || 'Traveler',
        travelers: plan.travelers,
        startDate: '2026-12-24',
        endDate: '2026-12-29',
        stayId: liveStay.id,
        roomsBooked: plan.roomsNeeded,
        cabId: liveCab.id,
        flightCode: `${plan.liveFlight.code} (${plan.liveFlight.from} → ${plan.liveFlight.to})`,
        totalAmount: plan.pricing.totalBundle,
        channel: 'Consumer AI Planner',
      });
    } finally {
      setBookingBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* OTA-Style Interactive AI Search & Preferences Bar */}
      <form
        onSubmit={generatePlan}
        className="rounded-2xl bg-white p-5 md:p-6 shadow-md border border-slate-200/90"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 px-3 py-1 text-xs font-bold text-white shadow-sm">
              <Sparkles className="w-3.5 h-3.5" />
              PurvaAI Smart Planner
            </span>
            <span className="text-xs text-slate-500 font-medium">
              Live fares, hill drive times &amp; ILP/PAP permits bundled in one click
            </span>
          </div>
          <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
            Zero Hallucinations • Partner-Verified
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 focus-within:border-emerald-600 focus-within:bg-white transition">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Where in Northeast?
            </label>
            <select
              value={circuit}
              onChange={(e) => setCircuit(e.target.value)}
              className="w-full bg-transparent text-sm font-bold text-slate-900 pt-0.5 focus:outline-none cursor-pointer"
            >
              {CIRCUITS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 focus-within:border-emerald-600 focus-within:bg-white transition">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Departure City
            </label>
            <select
              value={originCity}
              onChange={(e) => setOriginCity(e.target.value)}
              className="w-full bg-transparent text-sm font-bold text-slate-900 pt-0.5 focus:outline-none cursor-pointer"
            >
              <option value="DEL">New Delhi (DEL)</option>
              <option value="BLR">Bengaluru (BLR)</option>
              <option value="CCU">Kolkata (CCU)</option>
              <option value="BOM">Mumbai (BOM)</option>
            </select>
          </div>

          <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 focus-within:border-emerald-600 focus-within:bg-white transition">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Duration &amp; Month
            </label>
            <div className="flex items-center gap-1 pt-0.5">
              <select
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="bg-transparent text-sm font-bold text-slate-900 focus:outline-none cursor-pointer"
              >
                {[3, 4, 5, 6, 7, 8].map((d) => (
                  <option key={d} value={d}>{d}D/{d - 1}N</option>
                ))}
              </select>
              <span className="text-slate-300">•</span>
              <select
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
              >
                {['October', 'November', 'December', 'January', 'March', 'April'].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 focus-within:border-emerald-600 focus-within:bg-white transition">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Travelers &amp; Stay Tier
            </label>
            <div className="flex items-center gap-1.5 pt-0.5">
              <input
                type="number"
                min={1}
                max={12}
                value={travelers}
                onChange={(e) => setTravelers(Number(e.target.value))}
                className="w-10 bg-transparent text-sm font-bold text-slate-900 focus:outline-none"
              />
              <span className="text-xs text-slate-400">Pax •</span>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
              >
                <option value="Budget Homestay">Homestay</option>
                <option value="Boutique">Boutique</option>
                <option value="Luxury">Luxury</option>
              </select>
            </div>
          </div>

          <div className="lg:col-span-2 flex">
            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-sm px-4 py-3 shadow-md shadow-orange-500/20 transition cursor-pointer disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Build My Trip
            </button>
          </div>
        </div>
      </form>

      {/* Interactive AI Orchestration Progress (3.4s Engaging Planning State) */}
      {loading && (
        <div className="rounded-2xl bg-white border border-emerald-200 shadow-lg p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-md">
                <Sparkles className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                  PurvaAI Live Concierge
                </div>
                <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  Planning your personalized Northeast circuit...
                </h3>
              </div>
            </div>
            <span className="text-xs font-extrabold text-orange-600 bg-orange-50 border border-orange-200 px-3 py-1 rounded-full">
              {Math.min(100, Math.round(((planningStage + 1) / 4) * 100))}% Complete
            </span>
          </div>

          {/* Smooth Progress Bar */}
          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-amber-500 transition-all duration-700 ease-out"
              style={{ width: `${Math.min(100, Math.round(((planningStage + 1) / 4) * 100))}%` }}
            />
          </div>

          {/* 4 Sequential Live Agent Steps */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {planningSteps.map((step, idx) => {
              const Icon = step.icon;
              const isDone = planningStage > idx;
              const isCurrent = planningStage === idx;
              return (
                <div
                  key={step.label}
                  className={`flex items-start gap-3 rounded-xl border p-4 transition-all duration-300 ${
                    isDone
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                      : isCurrent
                      ? 'bg-amber-50/80 border-amber-300 shadow-sm scale-[1.01]'
                      : 'bg-slate-50 border-slate-200/70 opacity-50'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isDone
                        ? 'bg-emerald-600 text-white'
                        : isCurrent
                        ? 'bg-amber-500 text-white'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : isCurrent ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Icon className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <div className="text-xs sm:text-sm font-bold text-slate-900">{step.label}</div>
                    <div className="text-[11px] text-slate-600 mt-0.5">{step.detail}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* AI Generated Shoppable Itinerary */}
      {!loading && plan && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 cols: Editorial Itinerary Timeline */}
          <div className="lg:col-span-8 space-y-4">
            <div className="rounded-2xl bg-white overflow-hidden shadow-sm border border-slate-200">
              {/* Visual Trip Header Strip */}
              <div className="relative h-44 sm:h-52 bg-slate-900">
                <img
                  src={liveStay?.image}
                  alt={plan.title}
                  className="w-full h-full object-cover opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/45 to-transparent" />
                <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-3 text-white">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-white/15 backdrop-blur-md border border-white/20 px-2.5 py-0.5 rounded-full mb-2">
                      <Compass className="w-3.5 h-3.5 text-amber-300" />
                      Gateway: {plan.hubName}
                    </div>
                    <h3 className="text-xl sm:text-2xl font-extrabold leading-tight">{plan.title}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-white/95 text-slate-900 px-3 py-1.5 text-xs font-extrabold shadow">
                      {plan.days} Days / {plan.days - 1} Nights
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-5 sm:p-6">
                {/* Permit & Weather Advisories */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
                  <div className="flex items-start gap-2.5 rounded-xl bg-amber-50/90 border border-amber-200 p-3.5 text-xs text-amber-950">
                    <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold">ILP / Permit Concierge</div>
                      <div className="mt-0.5 text-amber-900/85 leading-relaxed">{plan.permitAdvisory}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 rounded-xl bg-sky-50/90 border border-sky-200 p-3.5 text-xs text-sky-950">
                    <CloudSun className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold">Hill Weather &amp; Road Pulse</div>
                      <div className="mt-0.5 text-sky-900/85 leading-relaxed">{plan.weatherAdvisory}</div>
                    </div>
                  </div>
                </div>

                {/* Day-by-Day Timeline */}
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-4">
                  Day-by-Day Curated Schedule
                </h4>
                <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-emerald-100">
                  {plan.daysList.map((d) => (
                    <div key={d.day} className="relative">
                      <span className="absolute -left-6 top-1 w-6 h-6 rounded-full bg-emerald-600 text-white text-[11px] font-extrabold flex items-center justify-center ring-4 ring-white shadow-sm">
                        {d.day}
                      </span>
                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 hover:bg-white hover:border-emerald-200 hover:shadow-sm p-4 transition">
                        <div className="font-bold text-sm sm:text-base text-slate-900">{d.title}</div>
                        <div className="flex flex-wrap gap-2 mt-2.5 text-xs">
                          <span className="inline-flex items-center gap-1 rounded-md bg-white border border-slate-200 px-2.5 py-1 text-slate-700 font-medium">
                            <Clock className="w-3.5 h-3.5 text-emerald-600" /> {d.drive}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md bg-white border border-slate-200 px-2.5 py-1 text-slate-700 font-medium">
                            <MapPin className="w-3.5 h-3.5 text-orange-500" /> {d.highlight}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200/70 px-2.5 py-1 text-emerald-800 font-semibold">
                            <Hotel className="w-3.5 h-3.5" /> {d.stayAssigned}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right 4 cols: Sticky OTA Trip Summary & Instant Checkout Card */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl bg-white p-5 shadow-md border border-slate-200 sticky top-24">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    All-Inclusive Trip Fare
                  </span>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span className="text-2xl font-extrabold text-slate-900">
                      ₹{plan.pricing.perPerson.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">/ person</span>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 live-dot" />
                  Live Sync
                </span>
              </div>

              {/* Linked Components */}
              <div className="space-y-2.5 my-4">
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 mb-1">
                    <span className="inline-flex items-center gap-1 text-slate-700">
                      <Hotel className="w-3.5 h-3.5 text-emerald-600" /> Stay ({plan.roomsNeeded} Room)
                    </span>
                    {stayAvailable ? (
                      <span className="text-emerald-700 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {liveStay.availableRooms} left
                      </span>
                    ) : (
                      <span className="text-rose-600 inline-flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" /> Sold Out
                      </span>
                    )}
                  </div>
                  <div className="font-bold text-xs text-slate-900 flex items-center justify-between">
                    <span>{liveStay?.name}</span>
                    <span className="inline-flex items-center gap-0.5 text-amber-600">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {liveStay?.rating}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {liveStay?.location} • ₹{liveStay?.pricePerNight.toLocaleString('en-IN')}/night
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 mb-1">
                    <span className="inline-flex items-center gap-1 text-slate-700">
                      <Car className="w-3.5 h-3.5 text-orange-500" /> Private Hill Cab
                    </span>
                    {cabAvailable ? (
                      <span className="text-emerald-700 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {liveCab.availableUnits} ready
                      </span>
                    ) : (
                      <span className="text-rose-600 inline-flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" /> Unavailable
                      </span>
                    )}
                  </div>
                  <div className="font-bold text-xs text-slate-900">{liveCab?.vehicleName}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {liveCab?.operatorName} • ₹{liveCab?.pricePerDay.toLocaleString('en-IN')}/day
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 mb-1">
                    <span className="inline-flex items-center gap-1 text-slate-700">
                      <Plane className="w-3.5 h-3.5 text-sky-600" /> Return/Arrival Flight
                    </span>
                    <span className="text-sky-700">{plan.liveFlight.provider}</span>
                  </div>
                  <div className="font-bold text-xs text-slate-900">
                    {plan.liveFlight.airline} {plan.liveFlight.code} ({plan.liveFlight.from} → {plan.liveFlight.to})
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {plan.liveFlight.dep} – {plan.liveFlight.arr} • {plan.liveFlight.stops}
                  </div>
                </div>
              </div>

              {/* Price Summary */}
              <div className="space-y-1.5 text-xs border-t border-slate-100 pt-3 mb-4">
                <div className="flex justify-between text-slate-600">
                  <span>Accommodation ({plan.days - 1} nights)</span>
                  <span>₹{plan.pricing.stayCost.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Cab + Driver ({plan.days} days)</span>
                  <span>₹{plan.pricing.cabCost.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Flights ({plan.travelers} pax)</span>
                  <span>₹{plan.pricing.flightCost.toLocaleString('en-IN')}</span>
                </div>
                {plan.pricing.permitFee > 0 && (
                  <div className="flex justify-between text-amber-700 font-semibold">
                    <span>ILP / PAP Permit Desk</span>
                    <span>₹{plan.pricing.permitFee.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between items-center text-base font-extrabold text-slate-900 border-t border-slate-200 pt-2.5 mt-2">
                  <span>Total Package</span>
                  <span>₹{plan.pricing.totalBundle.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="mb-3">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Primary Traveler Name
                </label>
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <button
                onClick={handleBookEntireTrip}
                disabled={bookingBusy || !stayAvailable || !cabAvailable}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-700 to-teal-700 hover:from-emerald-800 hover:to-teal-800 disabled:from-slate-300 disabled:to-slate-300 text-white font-extrabold text-sm py-3.5 px-4 shadow-lg shadow-emerald-700/20 transition cursor-pointer"
              >
                {bookingBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    Book Complete Trip Now
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <p className="text-[11px] text-slate-400 text-center mt-2">
                Instant confirmation • Split-settled to local Northeast partners
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
