# PurvaTrails — Technical PRD & ₹10 Lakh Production Blueprint

## 1. Product Vision
A Northeast India–first Online Travel Agency (OTA) & Partner Operating System combining:
1. **Constraint-Aware AI Trip Planner** (hill travel times, ILP/PAP permits, seasonal advisories, live shoppable cart).
2. **Traditional Tour Packages** (dynamic hotel/cab tiering).
3. **Hotels / Homestays / Eco-Lodges Partner Panel** (real-time inventory sync, iCal + AxisRooms/STAAH/eZee webhook connectors, WhatsApp instant confirmation).
4. **Cabs & B2B Travel Agent Panel** (multi-day hill circuits, driver KYC assignment, 10% B2B net-rate ledger).
5. **Flight Booking Engine** (TripJack / TBO aggregator integration with `Search → Reprice → PNR`).

---

## 2. Production PostgreSQL Core Schema (Summary)
- `partners` (`id`, `kind` ['stay'|'cab_operator'|'travel_agent'], `name`, `phone`, `gstin`, `razorpay_account_id`, `sync_mode`)
- `stays` (`id`, `partner_id`, `state`, `location`, `permit_required`, `channel_manager_id`, `ical_export_url`, `ical_import_url`)
- `room_inventory` (`stay_id`, `date`, `total_units`, `available_units`, `rate_inr`, `is_blocked`, PRIMARY KEY (`stay_id`, `date`))
- `cab_fleet` (`id`, `partner_id`, `hub_airport`, `vehicle_class`, `per_day_rate`, `permit_states`)
- `bookings` (`id`, `customer_id`, `kind`, `total_inr`, `payment_status`, `permit_status`, `channel`, `created_at`)
- `booking_items` (`id`, `booking_id`, `item_type` ['stay'|'cab'|'flight'|'package'], `supplier_id`, `status`, `meta_json`)
- `flight_orders` (`id`, `booking_id`, `aggregator` ['tripjack'|'tbo'], `fare_token`, `pnr`, `ticket_numbers`, `status`)
- `settlements` (`id`, `booking_id`, `partner_id`, `gross_inr`, `commission_inr`, `tcs_inr`, `net_payout_inr`, `razorpay_transfer_id`)

---

## 3. Double-Booking Prevention (Concurrency Locking)
1. Acquire Redis distributed lock (`lock:stay:{stayId}:{dateRange}`) with 5s TTL.
2. Execute PostgreSQL transaction: `SELECT available_units FROM room_inventory WHERE stay_id = $1 AND date BETWEEN $2 AND $3 FOR UPDATE`.
3. Verify `available_units >= rooms_requested` for every night; decrement atomically.
4. Push `INVENTORY_UPDATED` over WebSockets + outbound webhook to AxisRooms/STAAH/iCal.

---

## 4. Running This Live Prototype
```powershell
cd C:\Users\sonow\.gemini\antigravity\scratch\purvatrails-ota
npm.cmd run build
npm.cmd start
```
Then open `http://localhost:4000` (or run `npm.cmd run dev:server` + `npm.cmd run dev:client` for HMR development).
