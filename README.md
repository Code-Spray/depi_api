# Travel Agency API

Backend API for the Travel Agency website: the customer portal, the admin dashboard, and (planned) an AI chatbot.

- **Stack:** Node.js (ES modules), Express 5, PostgreSQL (`pg`), JWT (`jsonwebtoken`), bcrypt, validator, cors, dotenv
- **Format:** JSON (`application/json`)
- **Auth:** Bearer JWT in the `Authorization` header, valid for 2 hours

---

## Project Structure

```
depi_api/
├── app.js                          # Express app setup, route mounting, 404 handler
├── db.js                           # PostgreSQL connection pool and connection test
├── package.json
├── controlers/                     # Request handlers (note: folder spelled "controlers")
│   ├── auth_controler.js           # signup, login
│   ├── user_controler.js           # get user by id
│   ├── trips_controlers.js         # public trip listing and details
│   ├── booking_controler.js        # create booking, get user bookings, get booking by id
│   ├── reviews_controler.js        # add review, list visible reviews for a trip
│   └── admin/
│       ├── admin_trips_controler.js
│       ├── admin_hotels_controler.js
│       ├── admin_booking_controler.js
│       └── admin_reviwes_controler.js
├── middlewares/
│   ├── auth_middleware.js          # checkUserBody, JWT helpers, requireAuth, requireAdmin
│   └── booking_middleware.js       # validateBookingBody
├── routes/
│   ├── auth_routes.js
│   ├── user_router.js
│   ├── trips_routes.js
│   ├── booking_routes.js
│   ├── reviews_router.js
│   └── admin_router.js
└── schema/
    ├── 01_schema.sql               # Core tables (required)
    ├── 02_seed.sql                 # Sample data (optional)
    └── 03_chatbot_kb.sql           # pgvector placeholder (not used yet)
```

---

## Setup

### 1. Environment variables

Create a `.env` file in the project root:

```
databaseUrl=postgres://user:password@host:5432/database
secret=your_jwt_secret
port=3000
```

| Variable | Used for |
|---|---|
| `databaseUrl` | PostgreSQL connection string (`db.js`) |
| `secret` | JWT signing and verification (`auth_controler.js`, `auth_middleware.js`) |
| `port` | HTTP port. Defaults to `3000` if not set. |

`.env` and `node_modules/` are listed in `.gitignore`.

### 2. Database

Create the schema on a new database:

```
psql "$databaseUrl" -f schema/01_schema.sql
```

Load the sample data (optional):

```
psql "$databaseUrl" -f schema/02_seed.sql
```

The chatbot schema `schema/03_chatbot_kb.sql` needs the `pgvector` extension on the server. Nothing in the API uses it yet.

### 3. Install and run

```
npm install
npm start
```

`npm start` runs `node app.js`. On startup, the app runs a test query (`SELECT NOW()`) and logs whether the database connection works.

### 4. Create an admin

Sign up normally through `POST /auth/signup`, then run:

```
UPDATE users_data SET role = 'admin' WHERE username = 'your_username';
```

---

## Conventions

**Base URL:** `http://localhost:3000` (in Postman: `{{baseUrl}}`)

**Naming:** request bodies use camelCase. Database-backed objects returned by the trip, hotel, and review endpoints use snake_case (`duration_days`, `image_url`, `is_visible`, `day_number`, `trip_id`, `created_at`). Booking list responses under `/admin/booking` also use snake_case. Booking detail responses use camelCase (see section 06).

**Response shapes:**

- Trip, hotel, booking, review, and admin endpoints use this envelope:
  ```json
  { "status": "success", "message": "...", "data": {}, "meta": null }
  ```
  Errors use `{ "status": "fail", "message": "..." }`.
- Auth endpoints use `{ "message": "..." }` for both success and error responses. Login and signup also return `status`, `data`, and `meta` on success.
- `GET /users/:id` returns the user row directly, with no envelope.

**Authorization levels:**

| Level | Meaning | Failure response |
|---|---|---|
| Public | No token needed | n/a |
| JWT | Valid token required | `401 { "status": "fail", "message": "unauthorized" }` |
| Admin JWT | Valid token with `role: "admin"` | `403 { "status": "fail", "message": "Forbidden: Admins only" }` |
| Owner or Admin | Token belongs to the resource owner, or the user is admin | `403 { "status": "fail", "message": "Forbidden" }` (`/users` returns `{ "message": "Forbidden" }`) |

Unknown routes return `404 { "message": "the endpoint doesn't exist" }`.

---

## 01. Authentication

### POST /auth/signup (Public)

**Request body**

```json
{
  "nickname": "Marwan",
  "username": "marwan",
  "email": "marwan@example.com",
  "password": "P@ss1"
}
```

| Field | Required | Rules |
|---|---|---|
| `nickname` | yes | non-empty string |
| `username` | yes | non-empty string |
| `email` | yes | non-empty string, valid email format |
| `password` | yes | non-empty string, at least 4 characters, at least one number |

The password is hashed with bcrypt before it is stored.

**Response: 201 Created**

```json
{
  "status": "success",
  "message": "User registered successfully",
  "data": { "token": "eyJhbGciOiJIUzI1NiIs...", "userId": 12, "role": "user" },
  "meta": null
}
```

**Errors**
- `400 { "message": "..." }`: validation failed. The message names the field.
- `409 { "message": "The username or email already exists" }`
- `500 { "message": "..." }`: hashing or database error.

### POST /auth/login (Public)

**Request body**

```json
{
  "username": "marwan",
  "password": "P@ss1"
}
```

| Field | Required | Rules |
|---|---|---|
| `username` | yes | non-empty string |
| `password` | yes | non-empty string, at least 4 characters, at least one number |

The password goes through the same strength check as signup.

**Response: 200 OK**

```json
{
  "status": "success",
  "message": "Login successful",
  "data": { "token": "eyJhbGciOiJIUzI1NiIs...", "userId": 12, "role": "user" },
  "meta": null
}
```

**Errors**
- `400 { "message": "..." }`: missing field or weak password.
- `401 { "message": "the username or password is Incorrect" }`
- `500 { "message": "Error from the Database while logging in" }`

### POST /auth/logout (Public): Not implemented

Planned. Until then, the client should delete the token.

---

## 02. Users

### GET /users/:id (JWT, owner or admin)

**Request:** `GET /users/12` with `Authorization: Bearer <JWT>`. No body.

**Response: 200 OK**

```json
{
  "id": 12,
  "username": "marwan",
  "email": "marwan@example.com",
  "nickname": "Marwan",
  "role": "user",
  "created_at": "2026-12-02T10:30:00.000Z"
}
```

**Errors**
- `400 { "message": "Invalid user id" }`
- `401 { "status": "fail", "message": "unauthorized" }`
- `403 { "message": "Forbidden" }`
- `404 { "message": "User not found" }`
- `500 { "message": "Error from the Database while getting the user" }`

---

## 03. Trips (Public)

Public endpoints return only trips where `is_visible = true`. A hidden trip returns `404` on public routes.

Trip object:

```json
{
  "id": 1,
  "title": "Sharm Weekend",
  "destination": "Sharm El Sheikh",
  "description": "Sample trip for testing",
  "price": "5500.00",
  "duration_days": 3,
  "image_url": null,
  "hotel_id": 1,
  "is_visible": true,
  "created_at": "2026-12-02T10:30:00.000Z",
  "updated_at": "2026-12-02T10:30:00.000Z",
  "itinerary": [
    { "id": 1, "day_number": 1, "title": "Arrival", "description": "Check-in and free time" }
  ]
}
```

`price` is a string because PostgreSQL `NUMERIC` values come back as strings. `hotel_id` is only the ID. Hotel details are not joined.

### GET /trips (Public)

**Query parameters (optional)**
- `page`: default `1`
- `limit`: default `10`, max `100`

**Response: 200 OK**

```json
{
  "status": "success",
  "message": "Trips fetched successfully",
  "data": [ { "...trip object..." } ],
  "meta": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 }
}
```

`total` and `totalPages` count visible trips only.

**Errors**
- `500 { "status": "fail", "message": "Error from the Database while getting the trips" }`

### GET /trips/:id (Public)

**Response: 200 OK**

```json
{
  "status": "success",
  "message": "Trip fetched successfully",
  "data": { "...trip object..." }
}
```

**Errors**
- `400 { "status": "fail", "message": "Invalid trip ID" }`
- `404 { "status": "fail", "message": "Trip not found" }`: also returned for hidden trips, so visitors cannot tell a hidden trip exists.
- `500 { "status": "fail", "message": "Error from the Database while getting the trip" }`

---

## 04. Trips (Admin)

All endpoints require an Admin JWT.

### GET /admin/trips

**Query parameters (optional)**
- `page`: default `1`
- `limit`: default `10`, max `100`
- `isVisible`: `true` or `false` to filter. Other values are ignored.

Returns visible and hidden trips. No body.

**Response: 200 OK**: same envelope as `GET /trips`, with `is_visible` included.

### POST /admin/trips

**Request body**

```json
{
  "title": "Luxor & Aswan 5 Days",
  "description": "Explore the temples",
  "destination": "Luxor",
  "price": 8500,
  "durationDays": 5,
  "imageUrl": "https://example.com/1.jpg",
  "hotelId": 1,
  "isVisible": true,
  "itinerary": [
    { "dayNumber": 1, "title": "Arrival", "description": "Nile dinner" },
    { "dayNumber": 2, "title": "Valley of the Kings", "description": "Guided tour" }
  ]
}
```

| Field | Required | Rules |
|---|---|---|
| `title` | yes | string, 1 to 200 characters |
| `destination` | yes | string, 1 to 150 characters |
| `description` | no | string |
| `price` | yes | number, 0 or more |
| `durationDays` | yes | integer, greater than 0 |
| `imageUrl` | no | string |
| `hotelId` | no | positive integer. Must match an existing hotel. |
| `isVisible` | no | boolean, default `true` |
| `itinerary` | no | array. Each item needs a unique positive integer `dayNumber` and a `title` up to 200 characters. `description` is optional. |

The trip and its itinerary are saved in one transaction. If an itinerary item fails, no trip is saved.

**Response: 201 Created**: the trip object with its itinerary.

**Errors**
- `400 { "status": "fail", "message": "..." }`: the message names the first invalid field, or `hotelId does not match any hotel`.
- `500 { "status": "fail", "message": "Error from the Database while creating trip" }`

### PUT /admin/trips/:id

Replaces the trip. Send the full body, same as POST.

- `isVisible` omitted: the current value is kept.
- `itinerary` omitted: the current itinerary is kept. If sent, it replaces the whole itinerary. Send `[]` to remove all days.

**Response: 200 OK**: the updated trip object with itinerary.

**Errors**
- `400 { "status": "fail", "message": "Invalid trip ID" }`
- `400`: validation error, same as POST.
- `404 { "status": "fail", "message": "Trip not found" }`
- `500 { "status": "fail", "message": "Error from the Database while updating trip" }`

### PATCH /admin/trips/:id/visibility

**Request body**

```json
{ "isVisible": false }
```

| Field | Required | Rules |
|---|---|---|
| `isVisible` | yes | boolean |

**Response: 200 OK**: the trip object with itinerary.

**Errors**
- `400 { "status": "fail", "message": "Invalid trip ID" }`
- `400 { "status": "fail", "message": "isVisible must be a boolean" }`
- `404 { "status": "fail", "message": "Trip not found" }`
- `500 { "status": "fail", "message": "Error from the Database while updating trip visibility" }`

### DELETE /admin/trips/:id

Permanently deletes the trip. Its itinerary and its bookings are removed too (the foreign keys cascade). No body.

**Response: 200 OK**

```json
{
  "status": "success",
  "message": "Trip deleted successfully",
  "data": { "id": 1 },
  "meta": null
}
```

**Errors**
- `400 { "status": "fail", "message": "Invalid trip ID" }`
- `404 { "status": "fail", "message": "Trip not found" }`
- `500 { "status": "fail", "message": "Error from the Database while deleting trip" }`

---

## 05. Hotels (Admin)

All endpoints require an Admin JWT. Hotels link to trips through `hotelId`.

Hotel object:

```json
{
  "id": 1,
  "name": "Sample Hotel",
  "city": "Sharm El Sheikh",
  "country": "Egypt",
  "address": null,
  "stars": 4,
  "description": "Sample hotel for testing",
  "image_url": null,
  "created_at": "2026-12-02T10:30:00.000Z",
  "updated_at": "2026-12-02T10:30:00.000Z"
}
```

### GET /admin/hotels

**Query parameters (optional):** `page` (default `1`), `limit` (default `10`, max `100`). No body.

**Response: 200 OK**: the list envelope with `meta`.

### POST /admin/hotels

**Request body**

```json
{
  "name": "Sample Hotel",
  "city": "Sharm El Sheikh",
  "country": "Egypt",
  "address": "Naama Bay",
  "stars": 4,
  "description": "Sample hotel for testing",
  "imageUrl": "https://example.com/hotel.jpg"
}
```

| Field | Required | Rules |
|---|---|---|
| `name` | yes | string, 1 to 150 characters |
| `city` | no | up to 100 characters |
| `country` | no | up to 100 characters |
| `address` | no | up to 1000 characters |
| `stars` | no | integer from 1 to 5 |
| `description` | no | up to 5000 characters |
| `imageUrl` | no | up to 2000 characters |

Optional strings are trimmed. An empty string is stored as `null`.

**Response: 201 Created**: the hotel object.

**Errors**
- `400 { "status": "fail", "message": "..." }`: names the invalid field.
- `500 { "status": "fail", "message": "Error from the Database while creating hotel" }`

### PUT /admin/hotels/:id

Replaces the hotel. Send the full body, same as POST. Optional fields left out are set to `null`.

**Response: 200 OK**: the updated hotel object.

**Errors**
- `400 { "status": "fail", "message": "Invalid hotel ID" }`
- `400`: validation error.
- `404 { "status": "fail", "message": "Hotel not found" }`
- `500 { "status": "fail", "message": "Error from the Database while updating hotel" }`

### DELETE /admin/hotels/:id

Trips that used the hotel stay, and their `hotel_id` becomes `null`. No body.

**Response: 200 OK**

```json
{
  "status": "success",
  "message": "Hotel deleted successfully",
  "data": { "id": 1 },
  "meta": null
}
```

**Errors**
- `400 { "status": "fail", "message": "Invalid hotel ID" }`
- `404 { "status": "fail", "message": "Hotel not found" }`
- `500 { "status": "fail", "message": "Error from the Database while deleting hotel" }`

---

## 06. Bookings

### GET /booking (JWT)

Returns all bookings for the logged-in user, newest first. The user ID comes from the token.

**Query parameters (optional)**
- `page`: default `1`
- `limit`: default `10`, max `100`
- `status`: `New`, `Contacted`, `Confirmed`, or `Cancelled`

**Response: 200 OK**

```json
{
  "status": "success",
  "message": "Bookings fetched successfully",
  "data": [
    {
      "id": 101,
      "userId": 12,
      "status": "New",
      "createdAt": "2026-12-02T09:00:00.000Z",
      "trip": {
        "id": 1,
        "title": "Sharm Weekend",
        "destination": "Sharm El Sheikh",
        "price": "5500.00",
        "duration_days": 3,
        "image_url": null
      },
      "fullName": "Ahmed Ali",
      "email": "ahmed@example.com",
      "phone": "01098765432",
      "travelersCount": 2,
      "travelDate": "2027-01-15",
      "notes": "Need a double room"
    }
  ],
  "meta": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 }
}
```

**Errors**
- `400 { "status": "fail", "message": "status must be one of: New, Contacted, Confirmed, Cancelled" }`
- `401 { "status": "fail", "message": "unauthorized" }`
- `500 { "status": "fail", "message": "Error from the Database while getting bookings" }`

### POST /booking (JWT)

Creates a booking for the logged-in user. The user ID comes from the token.

**Request body**

```json
{
  "tripId": 1,
  "fullName": "Ahmed Ali",
  "email": "ahmed@example.com",
  "phone": "01098765432",
  "travelersCount": 2,
  "travelDate": "2027-01-15",
  "notes": "Need a double room"
}
```

| Field | Required | Rules |
|---|---|---|
| `tripId` | yes | positive integer. The trip must exist. |
| `fullName` | yes | 1 to 150 characters |
| `email` | yes | valid email, up to 255 characters |
| `phone` | yes | up to 30 characters |
| `travelersCount` | no | positive integer, default `1` |
| `travelDate` | no | `YYYY-MM-DD` |
| `notes` | no | string |

The endpoint does not check whether the trip is visible. A hidden trip can be booked if its ID is known.

**Response: 201 Created**

```json
{
  "status": "success",
  "message": "Booking request received",
  "data": { "bookingId": 101, "status": "New" },
  "meta": null
}
```

**Errors**
- `400 { "status": "fail", "message": "..." }`: validation error.
- `401 { "status": "fail", "message": "unauthorized" }`
- `404 { "status": "fail", "message": "Trip not found" }`
- `500 { "message": "Error from the Database while creating booking" }`

### GET /booking/:id (JWT, owner or admin)

No body. The `id` is in the URL.

**Response: 200 OK**

```json
{
  "status": "success",
  "message": "Booking fetched successfully",
  "data": {
    "id": 101,
    "userId": 12,
    "status": "New",
    "createdAt": "2026-12-02T09:00:00.000Z",
    "trip": { "id": 1, "title": "Sharm Weekend", "price": "5500.00" },
    "fullName": "Ahmed Ali",
    "email": "ahmed@example.com",
    "phone": "01098765432",
    "travelersCount": 2,
    "travelDate": "2027-01-15",
    "notes": "Need a double room"
  },
  "meta": null
}
```

**Errors**
- `400 { "status": "fail", "message": "Invalid booking ID" }`
- `401 { "status": "fail", "message": "unauthorized" }`
- `403 { "status": "fail", "message": "Forbidden" }`
- `404 { "status": "fail", "message": "Booking not found" }`
- `500 { "message": "Error from the Database while getting booking" }`

### GET /admin/booking (Admin JWT)

**Query parameters (optional)**
- `page`: default `1`
- `limit`: default `10`, max `100`
- `status`: one of `New`, `Contacted`, `Confirmed`, `Cancelled`. Any other value returns `400`.

No body.

**Response: 200 OK**

```json
{
  "status": "success",
  "message": "Bookings fetched successfully",
  "data": [
    {
      "id": 101,
      "trip_id": 1,
      "trip_title": "Sharm Weekend",
      "user_id": 12,
      "full_name": "Ahmed Ali",
      "email": "ahmed@example.com",
      "phone": "01098765432",
      "travelers": 2,
      "preferred_date": "2027-01-15",
      "status": "New",
      "created_at": "2026-12-02T09:00:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 }
}
```

Results are sorted newest first.

**Errors**
- `400 { "status": "fail", "message": "status must be one of: New, Contacted, Confirmed, Cancelled" }`
- `401 { "status": "fail", "message": "unauthorized" }`
- `403 { "status": "fail", "message": "Forbidden: Admins only" }`
- `500 { "status": "fail", "message": "Error from the Database while getting bookings" }`

### GET /admin/booking/:id (Admin JWT)

No body. The `id` is in the URL.

**Response: 200 OK**

```json
{
  "status": "success",
  "message": "Booking fetched successfully",
  "data": {
    "id": 101,
    "userId": 12,
    "status": "New",
    "createdAt": "2026-12-02T09:00:00.000Z",
    "updatedAt": "2026-12-02T09:00:00.000Z",
    "trip": { "id": 1, "title": "Sharm Weekend", "price": "5500.00" },
    "fullName": "Ahmed Ali",
    "email": "ahmed@example.com",
    "phone": "01098765432",
    "travelersCount": 2,
    "travelDate": "2027-01-15",
    "notes": "Need a double room"
  },
  "meta": null
}
```

**Errors**
- `400 { "status": "fail", "message": "Invalid booking ID" }`
- `401 { "status": "fail", "message": "unauthorized" }`
- `403 { "status": "fail", "message": "Forbidden: Admins only" }`
- `404 { "status": "fail", "message": "Booking not found" }`
- `500 { "status": "fail", "message": "Error from the Database while getting booking" }`

### PATCH /admin/booking/:id/status (Admin JWT)

**Request body**

```json
{ "status": "Confirmed" }
```

| Field | Required | Rules |
|---|---|---|
| `status` | yes | one of `New`, `Contacted`, `Confirmed`, `Cancelled` |

**Response: 200 OK**

```json
{
  "status": "success",
  "message": "Booking status updated successfully",
  "data": { "id": 101, "status": "Confirmed" },
  "meta": null
}
```

**Errors**
- `400 { "status": "fail", "message": "Invalid booking ID" }`
- `400 { "status": "fail", "message": "status must be one of: New, Contacted, Confirmed, Cancelled" }`
- `401 { "status": "fail", "message": "unauthorized" }`
- `403 { "status": "fail", "message": "Forbidden: Admins only" }`
- `404 { "status": "fail", "message": "Booking not found" }`
- `500 { "status": "fail", "message": "Error from the Database while updating booking status" }`

---

## 07. Reviews

### GET /reviews/:tripId (Public)

Returns visible reviews for a trip, newest first. No body.

**Response: 200 OK**

```json
{
  "status": "success",
  "message": "Trip reviews fetched successfully",
  "data": [
    {
      "id": 7,
      "trip_id": 1,
      "reviewer_name": "Sara",
      "rating": 5,
      "comment": "Amazing trip!",
      "created_at": "2026-11-20T08:00:00.000Z"
    }
  ],
  "meta": { "total": 1 }
}
```

**Errors**
- `400 { "status": "fail", "message": "Invalid trip ID" }`
- `404 { "status": "fail", "message": "Trip not found" }`
- `500 { "message": "Error from the Database while getting trip reviews" }`

### POST /reviews (JWT)

**Request body**

```json
{
  "tripId": 1,
  "name": "Sara",
  "rating": 5,
  "comment": "Amazing trip!"
}
```

| Field | Required | Rules |
|---|---|---|
| `tripId` | yes | positive integer. The trip must exist. |
| `name` | yes | non-empty, up to 100 characters |
| `rating` | yes | integer from 1 to 5 |
| `comment` | yes | non-empty string |

New reviews are visible by default. Rate limiting is not implemented yet.

**Response: 201 Created**: the review object with `is_visible: true`.

**Errors**
- `400 { "status": "fail", "message": "..." }`
- `401 { "status": "fail", "message": "unauthorized" }`
- `404 { "status": "fail", "message": "Trip not found" }`
- `500 { "status": "fail", "message": "Error from the Database while adding review" }`

### GET /admin/reviews (Admin JWT)

**Query parameters (optional):** `page`, `limit` (max `100`), `isVisible` (`true` or `false`). No body.

Returns all reviews, with `trip_title` joined from trips.

### PATCH /admin/reviews/:id/visibility (Admin JWT)

**Request body**

```json
{ "isVisible": false }
```

| Field | Required | Rules |
|---|---|---|
| `isVisible` | yes | boolean |

**Errors**
- `400 { "status": "fail", "message": "Invalid review ID" }`
- `400 { "status": "fail", "message": "isVisible must be a boolean" }`
- `404 { "status": "fail", "message": "Review not found" }`
- `500 { "status": "fail", "message": "Error from the Database while updating review visibility" }`

### DELETE /admin/reviews/:id (Admin JWT)

Permanently deletes a review. No body.

**Errors**
- `400 { "status": "fail", "message": "Invalid review ID" }`
- `404 { "status": "fail", "message": "Review not found" }`
- `500 { "status": "fail", "message": "Error from the Database while deleting review" }`

---

## 08. Company Info: Not implemented

The `company_info` table exists and the seed inserts one row, but no endpoints are wired.

Planned:
- `GET /company` (Public): About Us, WhatsApp number, email, phone, address
- `PUT /admin/company` (Admin JWT): updates the profile and triggers a chatbot knowledge base sync

---

## 09. AI Chatbot: Not implemented

Planned, no code yet.

- `POST /chat` (Public, rate-limited)
  ```json
  { "message": "What trips do you have in Luxor?", "sessionId": "abc-123" }
  ```
  Response: `{ "reply": "...", "handoffToWhatsApp": false, "whatsappUrl": null }` inside the usual envelope.
- `POST /admin/chatbot/refresh` (Admin JWT): re-chunks and re-embeds trips, hotels, and company info into the vector store. No body. Response includes `chunksUpdated`.

The placeholder table `kb_chunks` (in `schema/03_chatbot_kb.sql`) needs `pgvector`. Trip and hotel create/update endpoints are meant to trigger the knowledge base sync once this is built.

---

## Known Issues

- **Seed data:** `02_seed.sql` inserts trip items with `trip_id` 2 and 3, but the seeded trip is likely ID 1, so those inserts will fail the foreign key check. Check the IDs before running the seed.
- **Sensitive logging:** `signup` and `login` call `console.log(req.body)`, which writes plaintext passwords to the logs. Remove these lines.
- **Token logging:** `auth()` in `auth_middleware.js` logs the decoded token on every request.
- **Hidden trips can be booked:** `POST /booking` does not check `is_visible`.
- **Inconsistent field naming:** `GET /admin/booking` returns snake_case fields, while `GET /admin/booking/:id` and `GET /booking/:id` return camelCase. Pick one style and make them match.
- **Inconsistent error shapes:** the auth and user modules use `{ "message" }` only, and some booking and review 500 responses omit `status`.
- **Folder spelling:** `controlers/` is misspelled. Renaming it means updating every import.
- **No rate limiting:** `POST /reviews` and the planned `POST /chat` need it.
- **Hard-coded bcrypt cost:** signup uses a salt round of `5`. Consider `10` or higher for production.

---

## Endpoint Index

| Method | Endpoint | Access | Status |
|---|---|---|---|
| POST | /auth/signup | Public | Done |
| POST | /auth/login | Public | Done |
| POST | /auth/logout | Public | Planned |
| GET | /users/:id | Owner or Admin | Done |
| GET | /trips | Public | Done |
| GET | /trips/:id | Public | Done |
| GET | /admin/trips | Admin | Done |
| POST | /admin/trips | Admin | Done |
| PUT | /admin/trips/:id | Admin | Done |
| PATCH | /admin/trips/:id/visibility | Admin | Done |
| DELETE | /admin/trips/:id | Admin | Done |
| GET | /admin/hotels | Admin | Done |
| POST | /admin/hotels | Admin | Done |
| PUT | /admin/hotels/:id | Admin | Done |
| DELETE | /admin/hotels/:id | Admin | Done |
| GET | /booking | JWT | Done |
| POST | /booking | JWT | Done |
| GET | /booking/:id | Owner or Admin | Done |
| GET | /admin/booking | Admin | Done |
| GET | /admin/booking/:id | Admin | Done |
| PATCH | /admin/booking/:id/status | Admin | Done |
| GET | /reviews/:tripId | Public | Done |
| POST | /reviews | JWT | Done |
| GET | /admin/reviews | Admin | Done |
| PATCH | /admin/reviews/:id/visibility | Admin | Done |
| DELETE | /admin/reviews/:id | Admin | Done |
| GET | /company | Public | Planned |
| PUT | /admin/company | Admin | Planned |
| POST | /chat | Public | Planned |
| POST | /admin/chatbot/refresh | Admin | Planned |
