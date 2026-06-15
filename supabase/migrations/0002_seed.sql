-- RepairFlow demo seed data (electronics repair).
-- Safe to run on a fresh project. Uses fixed UUIDs so tracking links are stable.

-- Customers ------------------------------------------------------------------
insert into public.customers (id, full_name, email, phone) values
  ('11111111-1111-1111-1111-111111111111', 'Sarah Miller',  'sarah.miller@example.com',  '(555) 014-9921'),
  ('11111111-1111-1111-1111-111111111112', 'Sarah Jenkins', 'sarah.jenkins@example.com', '(555) 019-2834'),
  ('11111111-1111-1111-1111-111111111113', 'Alex Mercer',   'alex.mercer@example.com',   '(555) 771-0042'),
  ('11111111-1111-1111-1111-111111111114', 'John Doe',      'john.doe@example.com',      '(555) 222-7788'),
  ('11111111-1111-1111-1111-111111111115', 'Alice Smith',   'alice.smith@example.com',   '(555) 332-1190')
on conflict (id) do nothing;

-- Devices --------------------------------------------------------------------
insert into public.devices (id, customer_id, device_type, brand, model, color, serial_number, imei, storage) values
  ('22222222-2222-2222-2222-222222220001', '11111111-1111-1111-1111-111111111111', 'tablet',     'Apple',    'iPad Pro 12.9"',     'Space Gray', '7XJ-904',      null,              '256 GB'),
  ('22222222-2222-2222-2222-222222220002', '11111111-1111-1111-1111-111111111114', 'smartphone', 'Apple',    'iPhone 15 Pro Max',  'Titanium',   'F2LXC1ABHG04', '356938035643809', '256 GB'),
  ('22222222-2222-2222-2222-222222220003', '11111111-1111-1111-1111-111111111115', 'smartphone', 'Samsung',  'Galaxy S23',         'Phantom Black','RZ8-XYZ1234', '356820419988123', '128 GB'),
  ('22222222-2222-2222-2222-222222220004', '11111111-1111-1111-1111-111111111113', 'laptop',     'Apple',    'MacBook Pro 16-inch','Space Black','C7G2H4K9LMNP', null,              '512 GB SSD'),
  ('22222222-2222-2222-2222-222222220005', '11111111-1111-1111-1111-111111111112', 'laptop',     'Apple',    'MacBook Pro 16-inch','Silver',     'C02XK1ABJG5H', null,              '1 TB SSD'),
  ('22222222-2222-2222-2222-222222220006', '11111111-1111-1111-1111-111111111112', 'smartphone', 'Apple',    'iPhone 15 Pro Max',  'Blue',       'ABC-1234',     '356938035699001', '256 GB')
on conflict (id) do nothing;

-- Repair jobs ----------------------------------------------------------------
insert into public.repair_jobs
  (id, job_number, public_token, customer_id, device_id, status, issue_summary, diagnosis_notes,
   progress_pct, location, estimated_completion, total_cost, cancel_reason) values
  -- Customer tracking: awaiting approval (in progress)
  ('33333333-3333-3333-3333-333333330001', '4829', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
   '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222220001', 'awaiting_approval',
   'Cracked display, unresponsive touch in top-right quadrant.',
   'Diagnostic scan complete. Display assembly requires immediate replacement due to a faulty digitizer. Awaiting customer confirmation to proceed.',
   50, 'Bench 1', '2026-06-24', 180.00, null),
  -- Delayed (parts pending)
  ('33333333-3333-3333-3333-333333330002', 'RX-7890', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2',
   '11111111-1111-1111-1111-111111111114', '22222222-2222-2222-2222-222222220002', 'delayed',
   'Screen flickering and dead pixels after drop.',
   'OLED panel damaged. Replacement panel on back-order.',
   45, 'Bench 3', '2026-06-28', 0.00, null),
  -- Ready for pickup
  ('33333333-3333-3333-3333-333333330003', 'RO-48291', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3',
   '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222220001', 'ready_for_pickup',
   'Logic board liquid damage + display assembly.',
   'Board-level repair completed; display assembly replaced and tested.',
   100, 'Pickup Shelf', '2026-06-12', 1245.00, null),
  -- Canceled
  ('33333333-3333-3333-3333-333333330004', 'RO-7741', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa4',
   '11111111-1111-1111-1111-111111111115', '22222222-2222-2222-2222-222222220003', 'canceled',
   'Battery drains rapidly; intermittent shutdowns.',
   'Battery health at 61%. Estimate provided for battery + port.',
   30, null, null, 85.00, 'Customer declined estimate.'),
  -- Diagnosis (in bay/bench)
  ('33333333-3333-3333-3333-333333330005', 'RO-94821', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa5',
   '11111111-1111-1111-1111-111111111113', '22222222-2222-2222-2222-222222220004', 'diagnosis',
   'Will not power on; suspected logic board fault.',
   null, 33, 'Bench 2', '2026-06-20', 0.00, null),
  -- Parts ordered
  ('33333333-3333-3333-3333-333333330006', 'RO-4921', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa6',
   '11111111-1111-1111-1111-111111111112', '22222222-2222-2222-2222-222222220005', 'parts_ordered',
   'Swollen battery and failing display.',
   'Awaiting OEM battery assembly and OLED display before repair can commence.',
   50, 'Parts Bay', '2026-06-24', 0.00, null),
  -- Awaiting payment
  ('33333333-3333-3333-3333-333333330007', 'RO-5510', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa7',
   '11111111-1111-1111-1111-111111111112', '22222222-2222-2222-2222-222222220006', 'awaiting_payment',
   'Screen replacement and battery service.',
   'All repairs completed. Final inspection passed.',
   100, 'Pickup Shelf', '2026-06-14', 412.69, null)
on conflict (id) do nothing;

-- Job services (line items) --------------------------------------------------
insert into public.job_services (job_id, name, description, price) values
  ('33333333-3333-3333-3333-333333330001', 'Display Assembly Replacement', 'Parts & Labor', 180.00),
  ('33333333-3333-3333-3333-333333330007', 'Screen Replacement', 'Parts & Labor', 285.00),
  ('33333333-3333-3333-3333-333333330007', 'Battery Replacement', 'Includes calibration', 89.95),
  ('33333333-3333-3333-3333-333333330007', 'Shop Supplies & Disposal', null, 15.50);

-- Job parts (on order) -------------------------------------------------------
insert into public.job_parts (job_id, part_name, part_number, status, eta) values
  ('33333333-3333-3333-3333-333333330006', 'OEM Battery Assembly', 'BAT-99823-FD', 'shipped', '2026-06-24'),
  ('33333333-3333-3333-3333-333333330006', 'OLED Display Assembly', 'DSP-112-X', 'processing', null),
  ('33333333-3333-3333-3333-333333330002', 'OLED Display Assembly', 'DSP-441-A', 'processing', '2026-06-28');

-- Job updates (timeline) -----------------------------------------------------
insert into public.job_updates (job_id, label, note, created_at) values
  ('33333333-3333-3333-3333-333333330001', 'Device Received', 'Checked in at front desk', '2026-06-12 08:30+00'),
  ('33333333-3333-3333-3333-333333330001', 'Diagnosis Complete', 'Digitizer fault confirmed', '2026-06-13 11:15+00'),
  ('33333333-3333-3333-3333-333333330003', 'Device Received', null, '2026-06-08 09:10+00'),
  ('33333333-3333-3333-3333-333333330003', 'Repair Complete', 'Passed QA', '2026-06-12 16:40+00'),
  ('33333333-3333-3333-3333-333333330004', 'Device Dropped Off', null, '2026-06-09 08:30+00'),
  ('33333333-3333-3333-3333-333333330004', 'Diagnosis Complete', 'Estimate sent to customer', '2026-06-10 10:00+00');

-- Inventory ------------------------------------------------------------------
insert into public.parts_inventory (category, name, sku, quantity, price, location) values
  ('Screens',      'iPhone 13 OLED Screen',    'SCR-IP13-OLED', 24, 89.00,  'A1-03'),
  ('Screens',      'iPhone 15 Pro Display',    'SCR-IP15P',     11, 149.00, 'A1-07'),
  ('Batteries',    'Samsung S22 Battery',      'BAT-S22',       42, 24.50,  'B2-01'),
  ('Batteries',    'iPhone 14 OEM Battery',    'BAT-IP14',      30, 39.00,  'B2-04'),
  ('Charge Ports', 'iPad Pro Charge Port',     'CHG-IPADP',      8, 19.00,  'C1-02'),
  ('Logic Boards', 'MacBook Pro Logic Board',  'LB-MBP16',       3, 420.00, 'D3-01'),
  ('Cameras',      'Pixel 8 Rear Camera',      'CAM-PX8',       15, 45.00,  'E1-05');

-- Reviews --------------------------------------------------------------------
insert into public.reviews (customer_name, service_label, rating, comment, reply, created_at) values
  ('John Doe',  'MacBook Pro Logic Board Repair', 5,
   'Incredible service! The team was super transparent about the costs and got my laptop back to me a day early. Highly recommend the mobile updates feature, made it very easy to track.',
   null, '2026-06-12 14:00+00'),
  ('Alice Smith', 'Galaxy S23 Battery Replacement', 4,
   'Good work overall. The waiting room was a bit messy, but the technicians were professional and the phone runs great.',
   'Thanks Alice! We''ve since added more seating to the waiting area — hope to see you next time.',
   '2026-06-07 09:30+00');

-- Warranties -----------------------------------------------------------------
insert into public.warranties (service_name, device_label, status, expires_on) values
  ('Logic Board Repair', 'MacBook Pro 16-inch', 'active',   '2026-11-03'),
  ('Screen Replacement', 'Samsung Galaxy S23',  'expiring', '2026-06-26');
