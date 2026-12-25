import { useState } from 'react';
import {
  Car,
  UserCheck,
  Power,
  Plus,
  Minus,
  Briefcase,
  IndianRupee,
  Send,
} from 'lucide-react';

export default function CabAgentPanel({
  cabs,
  stays,
  bookings,
  onUpdateCab,
  onUpdateBooking,
  onCreateBooking,
}) {
  const [agentClientName, setAgentClientName] = useState('Karan Malhotra (Walk-in)');
  const [agentStayId, setAgentStayId] = useState(stays[0]?.id || '');
  const [agentCabId, setAgentCabId] = useState(cabs[0]?.id || '');
  const [agentDays, setAgentDays] = useState(4);

  const cabBookings = bookings.filter((b) => Boolean(b.cabId));

  const selectedStay = stays.find((s) => s.id === agentStayId);
  const selectedCab = cabs.find((c) => c.id === agentCabId);
  const grossQuote =
    ((selectedStay?.pricePerNight || 0) * Math.max(1, agentDays - 1)) +
    ((selectedCab?.pricePerDay || 0) * agentDays);
  const agentCommission = Math.round(grossQuote * 0.1);
  const agentNetRate = grossQuote - agentCommission;

  function handleB2bBook(e) {
    e.preventDefault();
    onCreateBooking({
      kind: 'B2B Agent Package',
      customerName: agentClientName,
      travelers: 4,
      startDate: '2026-12-27',
      endDate: '2026-12-31',
      stayId: agentStayId || null,
      roomsBooked: agentStayId ? 1 : 0,
      cabId: agentCabId || null,
      totalAmount: agentNetRate,
      channel: 'B2B Travel Agent Desk',
    });
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-r from-amber-950 via-slate-900 to-slate-900 text-white p-6 shadow-md">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-300 mb-1">
          <span className="w-2 h-2 rounded-full bg-amber-400 live-dot" />
          Real-Time Fleet Dispatch &amp; B2B Travel Agent Net-Rate Engine
        </div>
        <h2 className="text-2xl font-bold">Cab Operators &amp; Travel Agent Partner Console</h2>
        <p className="text-slate-300 text-sm mt-0.5">
          Assign hill-certified drivers, manage live fleet units, or place instant B2B agent bookings with 10% net margin.
        </p>
      </div>

      {/* Live Fleet Availability & Pricing */}
      <div>
        <h3 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
          <Car className="w-4 h-4 text-amber-600" />
          Live Fleet Availability &amp; Circuit Rate Sync
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cabs.map((cab) => (
            <div
              key={cab.id}
              className={`rounded-2xl bg-white border p-4 shadow-sm ${
                cab.isOnline ? 'border-slate-200' : 'border-rose-300 bg-rose-50/30'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold bg-amber-50 text-amber-900 px-2 py-0.5 rounded-full">
                    {cab.hub}
                  </span>
                  <h4 className="font-bold text-slate-900 mt-1.5">{cab.vehicleName}</h4>
                  <div className="text-xs text-slate-500">{cab.operatorName}</div>
                </div>
                <button
                  onClick={() => onUpdateCab(cab.id, { isOnline: !cab.isOnline })}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                    cab.isOnline
                      ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                      : 'bg-rose-600 text-white hover:bg-rose-700'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  {cab.isOnline ? 'Online' : 'Offline'}
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                  <div className="text-[11px] text-slate-500">Vehicles Ready</div>
                  <div className="flex items-center justify-between mt-1">
                    <button
                      onClick={() =>
                        onUpdateCab(cab.id, { availableUnits: Math.max(0, cab.availableUnits - 1) })
                      }
                      className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-base font-extrabold text-slate-900">{cab.availableUnits}</span>
                    <button
                      onClick={() => onUpdateCab(cab.id, { availableUnits: cab.availableUnits + 1 })}
                      className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                  <div className="text-[11px] text-slate-500">Per-Day Rate</div>
                  <div className="flex items-center justify-between mt-1">
                    <button
                      onClick={() =>
                        onUpdateCab(cab.id, { pricePerDay: Math.max(1500, cab.pricePerDay - 300) })
                      }
                      className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-sm font-extrabold text-slate-900 inline-flex items-center">
                      <IndianRupee className="w-3.5 h-3.5" />
                      {cab.pricePerDay.toLocaleString('en-IN')}
                    </span>
                    <button
                      onClick={() => onUpdateCab(cab.id, { pricePerDay: cab.pricePerDay + 300 })}
                      className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center cursor-pointer"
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

      {/* Two-Column: Dispatch Queue + B2B Agent Quick Booker */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-emerald-600" />
            Real-Time Cab Dispatch Queue ({cabBookings.length})
          </h3>
          <div className="space-y-3">
            {cabBookings.map((b) => {
              const cabObj = cabs.find((c) => c.id === b.cabId);
              return (
                <div
                  key={b.id}
                  className="rounded-xl border border-slate-200 p-4 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold bg-slate-900 text-white px-2 py-0.5 rounded">
                        {b.id}
                      </span>
                      <span className="font-bold text-sm text-slate-900">{b.cabName}</span>
                    </div>
                    <div className="text-xs text-slate-600 mt-1">
                      Client: <strong>{b.customerName}</strong> • {b.startDate} → {b.endDate}
                    </div>
                    <div className="text-xs text-indigo-700 mt-0.5 font-medium">
                      Driver: {b.assignedDriver || 'Not Assigned Yet'}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                        b.cabStatus === 'Dispatched' || b.cabStatus === 'Completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {b.cabStatus}
                    </span>

                    {!b.assignedDriver && cabObj?.driverPool?.[0] && (
                      <button
                        onClick={() => {
                          const drv = cabObj.driverPool[0];
                          onUpdateBooking(b.id, {
                            cabStatus: 'Dispatched',
                            assignedDriver: `${drv.name} (${drv.reg})`,
                            actor: 'Cab Dispatch Panel',
                          });
                        }}
                        className="rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-3 py-1.5 cursor-pointer"
                      >
                        Assign {cabObj.driverPool[0].name}
                      </button>
                    )}
                    {b.assignedDriver && b.cabStatus !== 'Completed' && (
                      <button
                        onClick={() =>
                          onUpdateBooking(b.id, {
                            cabStatus: 'Completed',
                            actor: 'Cab Dispatch Panel',
                          })
                        }
                        className="rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-3 py-1.5 cursor-pointer"
                      >
                        Mark Completed
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* B2B Travel Agent Desk */}
        <form
          onSubmit={handleB2bBook}
          className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3"
        >
          <div className="flex items-center gap-2 text-indigo-700 font-bold text-sm">
            <Briefcase className="w-4 h-4" />
            B2B Travel Agent Desk (10% Net Margin)
          </div>
          <p className="text-xs text-slate-500">
            Local travel agents book live homestay + cab bundles at net B2B rates for their clients.
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Client Name</label>
            <input
              value={agentClientName}
              onChange={(e) => setAgentClientName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Select Live Stay</label>
            <select
              value={agentStayId}
              onChange={(e) => setAgentStayId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              {stays.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.availableRooms} free • ₹{s.pricePerNight})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Select Live Cab</label>
            <select
              value={agentCabId}
              onChange={(e) => setAgentCabId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              {cabs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.vehicleName} ({c.availableUnits} free • ₹{c.pricePerDay}/d)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Trip Days</label>
            <input
              type="number"
              min={2}
              max={10}
              value={agentDays}
              onChange={(e) => setAgentDays(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-3 text-xs space-y-1">
            <div className="flex justify-between text-slate-600">
              <span>Retail Quote</span>
              <span>₹{grossQuote.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-emerald-700 font-semibold">
              <span>Agent Margin (10%)</span>
              <span>-₹{agentCommission.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-sm font-extrabold text-indigo-950 border-t border-indigo-200 pt-1.5">
              <span>B2B Net Payable</span>
              <span>₹{agentNetRate.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-sm py-2.5 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Place B2B Booking &amp; Sync
          </button>
        </form>
      </div>
    </div>
  );
}
