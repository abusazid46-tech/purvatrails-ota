import { useState } from 'react';
import {
  Hotel,
  CheckCircle2,
  XCircle,
  MessageSquare,
  RefreshCw,
  Power,
  Plus,
  Minus,
  IndianRupee,
} from 'lucide-react';

export default function StayPartnerPanel({ stays, bookings, onUpdateStay, onUpdateBooking }) {
  const [selectedStayId, setSelectedStayId] = useState('ALL');

  const stayBookings = bookings.filter((b) => {
    if (!b.stayId) return false;
    if (selectedStayId !== 'ALL' && b.stayId !== selectedStayId) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 to-indigo-950 text-white p-6 shadow-md flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-300 mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400 live-dot" />
            Real-Time Two-Way Sync Active (WebSockets + AxisRooms / STAAH / Airbnb iCal)
          </div>
          <h2 className="text-2xl font-bold">Hotels, Homestays &amp; Eco-Lodges Partner Console</h2>
          <p className="text-slate-300 text-sm mt-0.5">
            Any room block, rate edit, or booking confirmation here updates the Consumer Portal &amp; AI Planner instantly.
          </p>
        </div>
        <select
          value={selectedStayId}
          onChange={(e) => setSelectedStayId(e.target.value)}
          className="rounded-xl bg-white/10 border border-white/20 text-white text-sm px-3 py-2"
        >
          <option value="ALL" className="text-slate-900">All Partner Properties ({stays.length})</option>
          {stays.map((s) => (
            <option key={s.id} value={s.id} className="text-slate-900">
              {s.name} ({s.location})
            </option>
          ))}
        </select>
      </div>

      {/* Live Inventory & Rate Sync Grid */}
      <div>
        <h3 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
          <RefreshCw className="w-4 h-4 text-emerald-600" />
          Live Property Inventory &amp; Rate Manager
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {stays
            .filter((s) => selectedStayId === 'ALL' || s.id === selectedStayId)
            .map((stay) => (
              <div
                key={stay.id}
                className={`rounded-2xl bg-white border p-4 shadow-sm transition ${
                  stay.isOpen ? 'border-slate-200' : 'border-rose-300 bg-rose-50/30'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                      {stay.type} • {stay.syncSource}
                    </span>
                    <h4 className="font-bold text-slate-900 mt-1.5">{stay.name}</h4>
                    <div className="text-xs text-slate-500">
                      Host: {stay.ownerName} ({stay.ownerPhone})
                    </div>
                  </div>
                  <button
                    onClick={() => onUpdateStay(stay.id, { isOpen: !stay.isOpen })}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer transition ${
                      stay.isOpen
                        ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                        : 'bg-rose-600 text-white hover:bg-rose-700'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    {stay.isOpen ? 'Open' : 'Blocked'}
                  </button>
                </div>

                {/* Live Room Counter */}
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                    <div className="text-[11px] font-medium text-slate-500">Available Rooms</div>
                    <div className="flex items-center justify-between mt-1">
                      <button
                        onClick={() =>
                          onUpdateStay(stay.id, { availableRooms: Math.max(0, stay.availableRooms - 1) })
                        }
                        className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-base font-extrabold text-slate-900">
                        {stay.availableRooms}/{stay.totalRooms}
                      </span>
                      <button
                        onClick={() =>
                          onUpdateStay(stay.id, {
                            availableRooms: Math.min(stay.totalRooms, stay.availableRooms + 1),
                          })
                        }
                        className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Live Rate Adjuster */}
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                    <div className="text-[11px] font-medium text-slate-500">Nightly Rate (INR)</div>
                    <div className="flex items-center justify-between mt-1">
                      <button
                        onClick={() =>
                          onUpdateStay(stay.id, { pricePerNight: Math.max(800, stay.pricePerNight - 300) })
                        }
                        className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-sm font-extrabold text-slate-900 inline-flex items-center">
                        <IndianRupee className="w-3.5 h-3.5" />
                        {stay.pricePerNight.toLocaleString('en-IN')}
                      </span>
                      <button
                        onClick={() => onUpdateStay(stay.id, { pricePerNight: stay.pricePerNight + 300 })}
                        className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Live Incoming Booking Queue */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Hotel className="w-4 h-4 text-indigo-600" />
            Real-Time Stay Booking Stream ({stayBookings.length})
          </h3>
          <span className="text-xs text-emerald-700 font-semibold inline-flex items-center gap-1">
            <MessageSquare className="w-3.5 h-3.5" /> WhatsApp Bot Auto-Notifies Hosts
          </span>
        </div>

        <div className="space-y-3">
          {stayBookings.map((b) => (
            <div
              key={b.id}
              className="rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4 bg-slate-50/60"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold bg-slate-900 text-white px-2 py-0.5 rounded">
                    {b.id}
                  </span>
                  <span className="text-sm font-bold text-slate-900">{b.stayName}</span>
                  <span className="text-xs bg-indigo-50 text-indigo-800 px-2 py-0.5 rounded-full font-medium">
                    {b.channel}
                  </span>
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  Guest: <strong>{b.customerName}</strong> ({b.travelers} pax, {b.roomsBooked} room) •{' '}
                  {b.startDate} to {b.endDate} • Permit: <span className="font-medium">{b.permitStatus}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                    b.stayStatus === 'Confirmed'
                      ? 'bg-emerald-100 text-emerald-800'
                      : b.stayStatus === 'Declined'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {b.stayStatus}
                </span>

                {b.stayStatus === 'Pending Host Ack' && (
                  <>
                    <button
                      onClick={() =>
                        onUpdateBooking(b.id, { stayStatus: 'Confirmed', actor: 'Stay Partner Panel' })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-3 py-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Confirm
                    </button>
                    <button
                      onClick={() =>
                        onUpdateBooking(b.id, { stayStatus: 'Declined', actor: 'Stay Partner Panel' })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-3 py-1.5 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Decline &amp; Release
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
