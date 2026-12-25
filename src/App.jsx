import { useEffect, useState } from 'react';
import {
  Compass,
  Sparkles,
  Package,
  Hotel,
  Car,
  Plane,
  Columns2,
  Activity,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Award,
  Headphones,
  ChevronDown,
  ChevronUp,
  MapPin,
  Tag,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';
import AiTripPlanner from './components/AiTripPlanner';
import ConsumerMarketplace from './components/ConsumerMarketplace';
import StayPartnerPanel from './components/StayPartnerPanel';
import CabAgentPanel from './components/CabAgentPanel';

const HERO_SLIDES = [
  {
    image: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1800&q=80',
    location: 'Sela Pass & Tawang, Arunachal Pradesh',
    alt: 'Misty Himalayan mountain peaks in Arunachal Pradesh',
  },
  {
    image: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1800&q=80',
    location: 'Sohra & Dawki Valleys, Meghalaya',
    alt: 'Lush green hills and waterfalls in Meghalaya',
  },
  {
    image: 'https://images.unsplash.com/photo-1549366021-9f761d450615?auto=format&fit=crop&w=1800&q=80',
    location: 'Kaziranga & Brahmaputra Basin, Assam',
    alt: 'Wildlife and golden grasslands in Assam',
  },
];

const DESTINATIONS = [
  {
    name: 'Meghalaya',
    subtitle: 'Living Roots, Sohra & Dawki',
    circuit: 'meghalaya',
    stateName: 'Meghalaya',
    tag: 'Most Popular',
    image: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=700&q=80',
  },
  {
    name: 'Arunachal',
    subtitle: 'Tawang, Sela Pass & Dirang',
    circuit: 'tawang',
    stateName: 'Arunachal Pradesh',
    tag: 'e-ILP Included',
    image: 'https://images.unsplash.com/photo-1605649487212-47bdab064df7?auto=format&fit=crop&w=700&q=80',
  },
  {
    name: 'Assam',
    subtitle: 'Kaziranga Safari & Majuli',
    circuit: 'kaziranga',
    stateName: 'Assam',
    tag: 'Safari Season',
    image: 'https://images.unsplash.com/photo-1549366021-9f761d450615?auto=format&fit=crop&w=700&q=80',
  },
  {
    name: 'Sikkim',
    subtitle: 'Gangtok, Lachung & Zero Point',
    circuit: 'sikkim',
    stateName: 'Sikkim',
    tag: 'Alpine Snow',
    image: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=700&q=80',
  },
  {
    name: 'Nagaland',
    subtitle: 'Kohima, Khonoma & Dzükou',
    circuit: 'nagaland',
    stateName: 'Nagaland',
    tag: 'Heritage Trail',
    image: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=700&q=80',
  },
];

export default function App() {
  const [portal, setPortal] = useState('consumer'); // 'consumer' | 'stay-partner' | 'cab-partner' | 'split'
  const [consumerTab, setConsumerTab] = useState('ai'); // 'ai' | 'flights' | 'stays' | 'packages' | 'cabs'
  const [splitPartnerTab, setSplitPartnerTab] = useState('stay');
  const [presetCircuit, setPresetCircuit] = useState('meghalaya');
  const [stayStatePreset, setStayStatePreset] = useState('All');
  const [showSyncDrawer, setShowSyncDrawer] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [heroSlide, setHeroSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const [state, setState] = useState({
    stays: [],
    cabs: [],
    packages: [],
    bookings: [],
    syncLogs: [],
  });
  const [sseConnected, setSseConnected] = useState(false);
  const [toast, setToast] = useState(null);

  function showToast(message, type = 'success') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }

  function applyStateUpdate(nextState) {
    if (!nextState) return;
    setState(nextState);
    try {
      const bc = new BroadcastChannel('purvatrails-sync');
      bc.postMessage(nextState);
      bc.close();
    } catch {
      // BroadcastChannel optional
    }
  }

  useEffect(() => {
    fetch('/api/state')
      .then((r) => r.json())
      .then((data) => {
        setState(data);
        setSseConnected(true);
      })
      .catch(() => {});

    let bc;
    try {
      bc = new BroadcastChannel('purvatrails-sync');
      bc.onmessage = (msg) => {
        if (msg.data) setState(msg.data);
      };
    } catch {
      // Ignore
    }

    const evtSource = new EventSource('/api/events');
    evtSource.onopen = () => setSseConnected(true);
    evtSource.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (parsed.state) {
          setState(parsed.state);
        }
      } catch {
        // Ignore heartbeat
      }
    };
    return () => {
      evtSource.close();
      if (bc) bc.close();
    };
  }, []);

  async function handleCreateBooking(payload) {
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Booking blocked by live inventory check', 'error');
      return;
    }
    if (data.state) applyStateUpdate(data.state);
    showToast(`Confirmed! Booking ${data.booking.id} synced to Partner Panels.`);
  }

  async function handleUpdateStay(id, updates) {
    const res = await fetch(`/api/stays/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (res.ok) {
      if (data.state) applyStateUpdate(data.state);
      showToast('Property inventory synced live to Traveler OTA');
    }
  }

  async function handleUpdateCab(id, updates) {
    const res = await fetch(`/api/cabs/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (res.ok) {
      if (data.state) applyStateUpdate(data.state);
      showToast('Cab fleet updated live on Traveler OTA');
    }
  }

  async function handleUpdateBooking(id, updates) {
    const res = await fetch(`/api/bookings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (res.ok) {
      if (data.state) applyStateUpdate(data.state);
      showToast(`Booking ${id} updated across all panels`);
    }
  }

  async function handleResetDemo() {
    const res = await fetch('/api/reset', { method: 'POST' });
    const data = await res.json();
    if (res.ok) {
      if (data.state) applyStateUpdate(data.state);
      showToast('Demo inventory & bookings reset');
    }
  }

  const pendingStayCount = state.bookings.filter((b) => b.stayStatus === 'Pending Host Ack').length;
  const awaitingDriverCount = state.bookings.filter((b) => b.cabStatus === 'Awaiting Driver').length;

  const consumerTabs = [
    { id: 'ai', label: 'AI Trip Planner', icon: Sparkles, badge: 'NEW' },
    { id: 'flights', label: 'Flights', icon: Plane },
    { id: 'stays', label: 'Hotels & Homestays', icon: Hotel },
    { id: 'packages', label: 'Holiday Packages', icon: Package },
    { id: 'cabs', label: 'Hill Cabs', icon: Car },
  ];

  const renderOtaDockAndContent = () => (
    <div className="space-y-8">
      {/* Floating MakeMyTrip/Goibibo-style Booking Dock (swipeable on mobile) */}
      <div className="bg-white rounded-2xl shadow-lg border border-slate-200/80 p-1.5 sm:p-2 flex items-center overflow-x-auto no-scrollbar gap-1.5">
        {consumerTabs.map((t) => {
          const Icon = t.icon;
          const active = consumerTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setConsumerTab(t.id)}
              className={`relative shrink-0 flex items-center gap-2 px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-emerald-700 to-teal-700 text-white shadow-md'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-amber-300' : 'text-slate-500'}`} />
              <span className="whitespace-nowrap">{t.label}</span>
              {t.badge && !active && (
                <span className="rounded-full bg-orange-500 text-white text-[9px] font-extrabold px-1.5 py-0.5 leading-none">
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main Active Booking Module */}
      {consumerTab === 'ai' ? (
        <AiTripPlanner
          stays={state.stays}
          cabs={state.cabs}
          presetCircuit={presetCircuit}
          onBookBundle={handleCreateBooking}
        />
      ) : (
        <ConsumerMarketplace
          activeTab={consumerTab}
          stays={state.stays}
          cabs={state.cabs}
          packages={state.packages}
          stateFilterPreset={stayStatePreset}
          onCreateBooking={handleCreateBooking}
          onFlightBooked={(pnr, nextState) => {
            if (nextState) applyStateUpdate(nextState);
            showToast(`E-Ticket Issued! PNR ${pnr}`);
          }}
        />
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f7f9] overflow-x-clip">
      {/* Slide-Over Sidebar Menu (Mobile & Quick Nav) */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
          />
          <aside className="relative z-10 w-80 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col justify-between overflow-y-auto">
            <div>
              {/* Sidebar Top Brand + Close */}
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-gradient-to-r from-emerald-900 to-teal-900 text-white">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                    <Compass className="w-5 h-5 text-amber-300" />
                  </div>
                  <div>
                    <div className="font-extrabold text-base leading-none">
                      Purva<span className="text-amber-300">Trails</span>
                    </div>
                    <div className="text-[10px] text-emerald-200 mt-0.5">Northeast India Travel OS</div>
                  </div>
                </div>
                <button
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close menu"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Section 1: Traveler Booking Modules */}
              <div className="p-4 border-b border-slate-100">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-2 mb-2">
                  Traveler Booking Modules
                </div>
                <div className="space-y-1">
                  {consumerTabs.map((t) => {
                    const Icon = t.icon;
                    const active = portal === 'consumer' && consumerTab === t.id;
                    return (
                      <button
                        key={t.id}
                        onClick={() => {
                          setPortal('consumer');
                          setConsumerTab(t.id);
                          setSidebarOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
                          active
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className={`w-4 h-4 ${active ? 'text-emerald-700' : 'text-slate-500'}`} />
                          {t.label}
                        </span>
                        {t.badge && (
                          <span className="rounded-full bg-orange-500 text-white text-[9px] font-extrabold px-2 py-0.5">
                            {t.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Section 2: Partner & Real-Time Portals */}
              <div className="p-4 border-b border-slate-100">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-2 mb-2">
                  Partner &amp; Agent Panels
                </div>
                <div className="space-y-1">
                  <button
                    onClick={() => {
                      setPortal('stay-partner');
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
                      portal === 'stay-partner'
                        ? 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Hotel className="w-4 h-4 text-indigo-600" />
                      Stay Partner Panel
                    </span>
                    {pendingStayCount > 0 && (
                      <span className="rounded-full bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5">
                        {pendingStayCount}
                      </span>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      setPortal('cab-partner');
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
                      portal === 'cab-partner'
                        ? 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Car className="w-4 h-4 text-amber-600" />
                      Cab &amp; Agent Panel
                    </span>
                    {awaitingDriverCount > 0 && (
                      <span className="rounded-full bg-indigo-600 text-white text-[10px] font-bold px-2 py-0.5">
                        {awaitingDriverCount}
                      </span>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      setPortal('split');
                      setSidebarOpen(false);
                    }}
                    className={`hidden md:flex w-full items-center justify-between px-3 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
                      portal === 'split'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Columns2 className="w-4 h-4 text-emerald-600" />
                      Split-Screen Sync Demo
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </button>
                </div>
              </div>

              {/* Section 3: Explore Northeast Regions */}
              <div className="p-4">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-2 mb-2">
                  Quick Region Jump
                </div>
                <div className="flex flex-wrap gap-1.5 px-1">
                  {DESTINATIONS.map((dest) => (
                    <button
                      key={dest.name}
                      onClick={() => {
                        setPortal('consumer');
                        setPresetCircuit(dest.circuit);
                        setStayStatePreset(dest.stateName);
                        setConsumerTab('stays');
                        setSidebarOpen(false);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-slate-100 hover:bg-emerald-100 hover:text-emerald-900 px-3 py-1.5 text-xs font-bold text-slate-700 cursor-pointer transition"
                    >
                      <MapPin className="w-3 h-3 text-emerald-600" />
                      {dest.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Sidebar Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                <span className={`w-2 h-2 rounded-full ${sseConnected ? 'bg-emerald-500 live-dot' : 'bg-rose-500'}`} />
                {sseConnected ? 'Real-Time Sync Active' : 'Offline'}
              </span>
              <button
                onClick={() => {
                  handleResetDemo();
                  setSidebarOpen(false);
                }}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 px-3 py-1.5 rounded-lg cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Sticky Responsive Travel Platform Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
        <div className="max-w-[1380px] mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Left: Hamburger Sidebar Trigger + Travel Brand */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="relative p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer transition"
            >
              <Menu className="w-5 h-5" />
              {(pendingStayCount + awaitingDriverCount) > 0 && (
                <span className="lg:hidden absolute -top-1 -right-1 w-4 h-4 rounded-full bg-orange-500 text-white text-[9px] font-extrabold flex items-center justify-center">
                  {pendingStayCount + awaitingDriverCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setPortal('consumer')}
              className="flex items-center gap-2 cursor-pointer text-left"
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-emerald-600 via-teal-700 to-emerald-900 text-white flex items-center justify-center shadow-md shadow-emerald-700/20">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-lg sm:text-xl tracking-tight text-slate-900">
                    Purva<span className="text-orange-500">Trails</span>
                  </span>
                </div>
                <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400 leading-none">
                  Seven Sisters &amp; Sikkim
                </div>
              </div>
            </button>
          </div>

          {/* Center (Desktop lg+): Portal / Partner Mode Switcher */}
          <div className="hidden lg:flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200/70">
            <button
              onClick={() => setPortal('consumer')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                portal === 'consumer' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Traveler Site
            </button>

            <button
              onClick={() => setPortal('stay-partner')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                portal === 'stay-partner'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Stay Partner
              {pendingStayCount > 0 && (
                <span className="rounded-full bg-orange-500 text-white text-[10px] px-1.5 leading-tight">
                  {pendingStayCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setPortal('cab-partner')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                portal === 'cab-partner'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Cab &amp; Agent
              {awaitingDriverCount > 0 && (
                <span className="rounded-full bg-indigo-600 text-white text-[10px] px-1.5 leading-tight">
                  {awaitingDriverCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setPortal('split')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                portal === 'split'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" />
              Split Sync Demo
            </button>
          </div>

          {/* Right: Live Sync Status + Quick Mobile Portal Pill + Reset */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => setPortal(portal === 'consumer' ? 'stay-partner' : 'consumer')}
              className="lg:hidden inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-slate-900 text-white cursor-pointer"
            >
              {portal === 'consumer' ? 'Partner App' : 'Traveler Site'}
            </button>

            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2 sm:px-2.5 py-1 rounded-full border ${
                sseConnected
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${sseConnected ? 'bg-emerald-500 live-dot' : 'bg-rose-500'}`} />
              <span className="hidden sm:inline">{sseConnected ? 'Live Sync' : 'Offline'}</span>
            </span>
            <button
              onClick={handleResetDemo}
              className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"
              title="Reset sample inventory and bookings"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Scenic Hero Banner with 3-Photo Crossfade (Consumer Storefront Only) */}
      {portal === 'consumer' && (
        <section className="relative bg-slate-950 text-white overflow-hidden">
          {HERO_SLIDES.map((slide, idx) => (
            <img
              key={slide.location}
              src={slide.image}
              alt={slide.alt}
              className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ease-in-out ${
                idx === heroSlide ? 'opacity-60 scale-105' : 'opacity-0 scale-100'
              }`}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/65 via-emerald-950/45 to-[#f4f7f9]" />

          <div className="relative max-w-[1380px] mx-auto px-4 sm:px-6 pt-10 pb-24 sm:pt-14 sm:pb-28 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 px-3.5 py-1 text-xs font-bold text-amber-300 mb-4">
                <Sparkles className="w-3.5 h-3.5" />
                India’s First AI-Native Northeast Travel Platform
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1]">
                Explore the Untamed{' '}
                <span className="font-display italic font-normal text-amber-300">
                  Northeast
                </span>
                , Effortlessly.
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-200/95 max-w-xl leading-relaxed">
                Flights, live-synced homestays, hill-certified cabs, curated packages &amp; instant ILP permit guidance across Assam, Meghalaya, Arunachal, Sikkim &amp; Nagaland.
              </p>

              <div className="flex flex-wrap gap-3 mt-5 text-xs font-semibold text-white/90">
                <span className="inline-flex items-center gap-1.5 bg-slate-900/45 backdrop-blur px-3 py-1.5 rounded-full border border-white/15">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> ILP &amp; RAP Permit Concierge
                </span>
                <span className="inline-flex items-center gap-1.5 bg-slate-900/45 backdrop-blur px-3 py-1.5 rounded-full border border-white/15">
                  <Award className="w-3.5 h-3.5 text-amber-400" /> Verified Local Homestays
                </span>
                <span className="inline-flex items-center gap-1.5 bg-slate-900/45 backdrop-blur px-3 py-1.5 rounded-full border border-white/15">
                  <Headphones className="w-3.5 h-3.5 text-sky-400" /> 24×7 Guwahati Ground Desk
                </span>
              </div>
            </div>

            {/* Hero Slide Caption & Indicator Pills */}
            <div className="flex flex-col items-start md:items-end gap-2.5 self-start md:self-end">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/60 backdrop-blur-md border border-white/20 px-3 py-1 text-xs font-semibold text-white">
                <MapPin className="w-3.5 h-3.5 text-amber-400" />
                <span>{HERO_SLIDES[heroSlide].location}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {HERO_SLIDES.map((s, idx) => (
                  <button
                    key={s.location}
                    onClick={() => setHeroSlide(idx)}
                    aria-label={`Show ${s.location}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === heroSlide ? 'w-7 bg-amber-400' : 'w-2 bg-white/50 hover:bg-white/80'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Main Container (Overlaps Hero on Consumer View like MMT/Goibibo) */}
      <main
        className={`flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 ${
          portal === 'consumer' ? '-mt-16 relative z-20 pb-12 space-y-12' : 'py-6'
        }`}
      >
        {portal === 'consumer' && (
          <>
            {renderOtaDockAndContent()}

            {/* Explore Northeast Destinations Strip */}
            <section className="space-y-4">
              <div className="flex items-end justify-between">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                    Handpicked Regions
                  </span>
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    Explore Northeast by Destination
                  </h2>
                </div>
                <span className="text-xs text-slate-500 hidden sm:inline">
                  Click any destination to jump into stays or AI itinerary
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {DESTINATIONS.map((dest) => (
                  <button
                    key={dest.name}
                    onClick={() => {
                      setPresetCircuit(dest.circuit);
                      setStayStatePreset(dest.stateName);
                      setConsumerTab('stays');
                      window.scrollTo({ top: 320, behavior: 'smooth' });
                    }}
                    className="group relative h-56 rounded-2xl overflow-hidden text-left shadow-sm hover:shadow-xl transition cursor-pointer"
                  >
                    <img
                      src={dest.image}
                      alt={dest.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />
                    <span className="absolute top-3 left-3 rounded-full bg-white/90 text-slate-900 text-[10px] font-extrabold px-2.5 py-0.5">
                      {dest.tag}
                    </span>
                    <div className="absolute bottom-3 left-3 right-3 text-white">
                      <div className="font-extrabold text-base flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-amber-400" />
                        {dest.name}
                      </div>
                      <div className="text-[11px] text-slate-200 mt-0.5">{dest.subtitle}</div>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Exclusive Travel Offers Ribbon */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 text-white p-5 shadow-sm flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded">
                    Code: NORTHEAST15
                  </span>
                  <div className="font-extrabold text-lg mt-1.5">Flat ₹1,500 Off AI Bundles</div>
                  <div className="text-xs text-orange-50 mt-0.5">On Flight + Homestay + Cab combos</div>
                </div>
                <Tag className="w-8 h-8 opacity-80 shrink-0" />
              </div>

              <div className="rounded-2xl bg-gradient-to-r from-emerald-700 to-teal-700 text-white p-5 shadow-sm flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded">
                    Code: ZEROFEE
                  </span>
                  <div className="font-extrabold text-lg mt-1.5">Zero Convenience Fee Flights</div>
                  <div className="text-xs text-emerald-50 mt-0.5">To GAU, IXB, SHL, DIB &amp; DMU</div>
                </div>
                <Plane className="w-8 h-8 opacity-80 shrink-0" />
              </div>

              <div className="rounded-2xl bg-gradient-to-r from-slate-900 to-indigo-900 text-white p-5 shadow-sm flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded">
                    Included Free
                  </span>
                  <div className="font-extrabold text-lg mt-1.5">Automated ILP &amp; Safari Desk</div>
                  <div className="text-xs text-slate-200 mt-0.5">Arunachal, Nagaland &amp; North Sikkim</div>
                </div>
                <ShieldCheck className="w-8 h-8 opacity-80 shrink-0" />
              </div>
            </section>
          </>
        )}

        {portal === 'stay-partner' && (
          <StayPartnerPanel
            stays={state.stays}
            bookings={state.bookings}
            onUpdateStay={handleUpdateStay}
            onUpdateBooking={handleUpdateBooking}
          />
        )}

        {portal === 'cab-partner' && (
          <CabAgentPanel
            cabs={state.cabs}
            stays={state.stays}
            bookings={state.bookings}
            onUpdateCab={handleUpdateCab}
            onUpdateBooking={handleUpdateBooking}
            onCreateBooking={handleCreateBooking}
          />
        )}

        {portal === 'split' && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-emerald-900 text-emerald-50 px-5 py-3 text-xs flex flex-wrap items-center justify-between gap-2 shadow-sm">
              <span>
                <strong>Live Sync Demo Mode:</strong> Book a trip on the left or edit rooms/rates/cabs on the right — both portals update in real time.
              </span>
              <div className="flex gap-1.5">
                <button
                  onClick={() => setSplitPartnerTab('stay')}
                  className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                    splitPartnerTab === 'stay' ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-white'
                  }`}
                >
                  Hotel / Homestay Panel
                </button>
                <button
                  onClick={() => setSplitPartnerTab('cab')}
                  className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                    splitPartnerTab === 'cab' ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-white'
                  }`}
                >
                  Cab &amp; Agent Panel
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
              <div className="rounded-3xl border border-slate-200 bg-white/80 p-4 shadow-sm">
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-3">
                  1. Traveler OTA Storefront
                </div>
                {renderOtaDockAndContent()}
              </div>
              <div className="rounded-3xl border border-slate-200 bg-white/80 p-4 shadow-sm">
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-3">
                  2. Partner Real-Time Panel
                </div>
                {splitPartnerTab === 'stay' ? (
                  <StayPartnerPanel
                    stays={state.stays}
                    bookings={state.bookings}
                    onUpdateStay={handleUpdateStay}
                    onUpdateBooking={handleUpdateBooking}
                  />
                ) : (
                  <CabAgentPanel
                    cabs={state.cabs}
                    stays={state.stays}
                    bookings={state.bookings}
                    onUpdateCab={handleUpdateCab}
                    onUpdateBooking={handleUpdateBooking}
                    onCreateBooking={handleCreateBooking}
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Authentic Travel Platform Footer */}
      <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-auto">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs">
          <div>
            <div className="flex items-center gap-2 text-white font-extrabold text-base mb-2">
              <Compass className="w-5 h-5 text-orange-400" />
              PurvaTrails
            </div>
            <p className="text-slate-400 leading-relaxed">
              Built exclusively for Northeast India — uniting AI itinerary planning, curated packages, direct homestay sync, hill cabs, and domestic flights.
            </p>
          </div>
          <div>
            <div className="font-bold text-white mb-2.5">Top Circuits</div>
            <ul className="space-y-1.5 text-slate-400">
              <li>Shillong, Sohra &amp; Dawki</li>
              <li>Tawang, Sela Pass &amp; Bum La</li>
              <li>Kaziranga &amp; Majuli Island</li>
              <li>Gangtok, Lachung &amp; Yumthang</li>
            </ul>
          </div>
          <div>
            <div className="font-bold text-white mb-2.5">Partner Ecosystem</div>
            <ul className="space-y-1.5 text-slate-400">
              <li>Homestay &amp; Eco-Lodge Channel Sync</li>
              <li>Hill Cab Fleet &amp; Driver Dispatch</li>
              <li>B2B Travel Agent Net Portal</li>
              <li>TripJack / TBO Flight API</li>
            </ul>
          </div>
          <div>
            <div className="font-bold text-white mb-2.5">24×7 Guwahati Travel Desk</div>
            <p className="text-slate-400">GS Road, Guwahati, Assam 781005</p>
            <p className="text-emerald-400 font-semibold mt-1">concierge@purvatrails.in</p>
          </div>
        </div>
      </footer>

      {/* Collapsible Floating Live Sync Pulse Pill (Unobtrusive) */}
      <div className="fixed bottom-3 left-3 sm:bottom-4 sm:left-4 z-40">
        {showSyncDrawer && (
          <div className="mb-2 w-[calc(100vw-1.5rem)] sm:w-96 rounded-2xl bg-slate-950/95 backdrop-blur text-slate-200 border border-slate-700 p-3.5 shadow-2xl">
            <div className="flex items-center justify-between text-xs font-bold text-emerald-400 mb-2">
              <span className="inline-flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5" /> Live Sync Stream
              </span>
              <button
                onClick={() => setShowSyncDrawer(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                Hide
              </button>
            </div>
            <div className="space-y-1.5 max-h-44 overflow-y-auto">
              {state.syncLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="rounded-lg bg-slate-900 border border-slate-800 px-2.5 py-1.5 text-[11px]">
                  <div className="flex justify-between text-amber-300 font-semibold">
                    <span>{log.source}</span>
                    <span className="text-slate-500">{new Date(log.ts).toLocaleTimeString()}</span>
                  </div>
                  <div className="text-slate-200 mt-0.5">{log.message}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          onClick={() => setShowSyncDrawer((v) => !v)}
          className="inline-flex items-center gap-2 rounded-full bg-slate-900/95 hover:bg-slate-800 text-white text-xs font-bold px-3.5 py-2 shadow-lg border border-slate-700 cursor-pointer"
        >
          <span className={`w-2 h-2 rounded-full ${sseConnected ? 'bg-emerald-400 live-dot' : 'bg-rose-400'}`} />
          <span>Sync Feed ({state.syncLogs.length})</span>
          {showSyncDrawer ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-16 sm:bottom-5 left-3 right-3 sm:left-auto sm:right-5 sm:max-w-md z-50 flex items-center gap-2.5 rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold shadow-xl border ${
            toast.type === 'error'
              ? 'bg-rose-950 text-rose-50 border-rose-700'
              : 'bg-emerald-950 text-emerald-50 border-emerald-700'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          )}
          {toast.message}
        </div>
      )}
    </div>
  );
}
