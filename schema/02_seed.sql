-- =====================================================
-- بيانات تجريبية (اختياري)
-- =====================================================
BEGIN;

INSERT INTO company_info (id, name, about_us, whatsapp_number, email, phone, address)
VALUES (1, 'Travel Agency', 'About us text...', '+200000000000', 'info@example.com', '+200000000000', 'Cairo, Egypt')
ON CONFLICT (id) DO NOTHING;

INSERT INTO hotels (name, city, country, stars, description)
VALUES ('Sample Hotel', 'Sharm El Sheikh', 'Egypt', 4, 'Sample hotel for testing');

INSERT INTO trips (title, destination, description, price, duration_days, hotel_id)
VALUES ('Sharm Weekend', 'Sharm El Sheikh', 'Sample trip for testing', 5500.00, 3, 1);

INSERT INTO trip_itinerary (trip_id, day_number, title, description) VALUES
  (1, 1, 'Arrival', 'Check-in and free time'),
  (1, 2, 'Diving day', 'Snorkeling trip'),
  (1, 3, 'Departure', 'Check-out');

COMMIT;

-- لعمل أدمن: سجّل يوزر عادي من /auth/signup وبعدين:
-- UPDATE users_data SET role = 'admin' WHERE username = 'your_username';
