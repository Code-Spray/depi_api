# Travel Agency API

Backend for the Travel Agency website (customer portal and admin dashboard).

- **Stack:** Node.js (ES modules), Express 5, PostgreSQL (`pg`), JWT (`jsonwebtoken`), bcrypt, validator
- **Format:** JSON (`application/json`)
- **Auth:** Bearer JWT in the `Authorization` header, valid for 2 hours

## Setup

Create a `.env` file in the project root:

```
databaseUrl=postgres://user:password@host:5432/database
secret=your_jwt_secret
port=3000
```

Create the schema on a new database:

```
psql "$databaseUrl" -f schema/01_schema.sql
```

Load the seed data (optional):

```
psql "$databaseUrl" -f schema/02_seed.sql
```

The chatbot schema `schema/03_chatbot_kb.sql` is a placeholder. It needs the `pgvector` extension on the server, and nothing in the API uses it yet.

Install and run:

```
npm install
npm start
```

To make an admin user, sign up normally through `POST /auth/signup`, then run:

```
UPDATE users_data SET role = 'admin' WHERE username = 'your_username';
```

---

## Conventions

**Base URL:** `http://localhost:3000` (in Postman: `{{baseUrl}}`)

**Naming:** request bodies use camelCase. Database-backed objects returned by the trip, hotel, and review endpoints use snake_case (`duration_days`, `image_url`, `is_visible`, `day_number`, `trip_id`, `created_at`).

**Response shapes:** Most endpoints in the trip, booking, review, and admin modules use this envelope:

```json
{ "status": "success", "message": "...", "data": {}, "meta": null }
```

Error responses in those modules use `{ "status": "fail", "message": "..." }`.

The auth and user modules use `{ "message": "..." }` for both success and error responses. `GET /users/:id` returns the user row directly, with no envelope.

**Authorization levels:**

| Level | Meaning | Failure response |
|---|---|---|
| Public | No token needed | n/a |
| JWT | Valid token required | `401 { "status": "fail", "message": "unauthorized" }` |
| Admin JWT | Valid token with `role: "admin"` | `403 { "status": "fail", "message": "Forbidden: Admins only" }` |
| Owner or Admin | Valid token, and the resource belongs to the user or the user is admin | `403 { "status": "fail", "message": "Forbidden" }` (`/users` returns `{ "message": "Forbidden" }`) |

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

Rules:
- All four fields are required and must be non-empty strings.
- `email` must be a valid email format.
- `password` must be at least 4 characters and contain at least one number.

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
- `400 { "message": "..." }` when validation fails. The message names the field.
- `409 { "message": "The username or email already exists" }`
- `500 { "message": "..." }` on hashing or database errors.

### POST /auth/login (Public)

**Request body**

```json
{
  "username": "marwan",
  "password": "P@ss1"
}
```

The same field rules as signup are applied to `password`, so the password must still pass the strength check.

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
- `400 { "message": "..." }` when `username` or `password` is missing, or the password does not meet the strength rules.
- `401 { "message": "the username or password is Incorrect" }`
- `500 { "message": "Error from the Database while logging in" }`

### POST /auth/logout (Public): Not implemented yet

Planned. Until then, the client should delete the token.

---

## 02. Users

### GET /users/:id (JWT, owner or admin)

**Request**

- URL: `GET /users/12`
- Header: `Authorization: Bearer <JWT>`

**Response: 200 OK**

The user row is returned directly, without the envelope:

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
- `403 { "message": "Forbidden" }` when the user is neither the owner nor an admin.
- `404 { "message": "User not found" }`
- `500 { "message": "Error from the Database while getting the user" }`

---

## 03. Trips (Public)

Public endpoints return only trips where `is_visible = true`. A hidden trip returns `404` on the public routes.

Trip object shape:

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

`price` is a string because PostgreSQL `NUMERIC` values come back as strings. `hotel_id` is returned as an ID only. The hotel details are not joined into the response.

### GET /trips (Public)

**Query parameters (optional)**
- `page`: default `1`
- `limit`: default `10`, maximum `100`

**Request**: `GET /trips?page=1&limit=10`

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

**Request**: `GET /trips/1`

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
- `404 { "status": "fail", "message": "Trip not found" }`. This is also returned for hidden trips, so visitors cannot tell that a hidden trip exists.
- `500 { "status": "fail", "message": "Error from the Database while getting the trip" }`

---

## 04. Trips (Admin)

All admin trip endpoints require an Admin JWT.

### GET /admin/trips (Admin JWT)

Lists all trips, visible and hidden.

**Query parameters (optional)**
- `page`: default `1`
- `limit`: default `10`, maximum `100`
- `isVisible`: `true` or `false` to filter. Any other value is ignored.

**Request**: `GET /admin/trips?page=1&limit=10&isVisible=false`

**Response: 200 OK**

```json
{
  "status": "success",
  "message": "Trips fetched successfully",
  "data": [ { "...trip object, including is_visible..." } ],
  "meta": { "page": 1, "limit": 10, "total": 2, "totalPages": 1 }
}
```

**Errors**
- `500 { "status": "fail", "message": "Error from the Database while getting trips" }`

### POST /admin/trips (Admin JWT)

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
| `imageUrl` | no | string (a single URL) |
| `hotelId` | no | positive integer. Must match an existing hotel. |
| `isVisible` | no | boolean, default `true` |
| `itinerary` | no | array. Each item needs a unique positive integer `dayNumber` and a `title` of up to 200 characters. `description` is optional. |

The trip and its itinerary are saved in one transaction, so a failed itinerary item leaves no trip behind.

**Response: 201 Created**

```json
{
  "status": "success",
  "message": "Trip created successfully",
  "data": { "...trip object with itinerary..." },
  "meta": null
}
```

**Errors**
- `400 { "status": "fail", "message": "..." }`. The message names the first invalid field, or says `hotelId does not match any hotel`.
- `500 { "status": "fail", "message": "Error from the Database while creating trip" }`

### PUT /admin/trips/:id (Admin JWT)

Replaces the trip. Send the full object with the same body as POST.

**Request**: `PUT /admin/trips/1`

Two fields are optional on update:
- `isVisible`: if omitted, the current value is kept.
- `itinerary`: if omitted, the current itinerary is kept. If sent, the whole itinerary is replaced. Send `[]` to remove all days.

**Response: 200 OK**

```json
{
  "status": "success",
  "message": "Trip updated successfully",
  "data": { "...updated trip object with itinerary..." },
  "meta": null
}
```

**Errors**
- `400 { "status": "fail", "message": "Invalid trip ID" }`
- `400 { "status": "fail", "message": "..." }`: validation error, same as POST.
- `404 { "status": "fail", "message": "Trip not found" }`
- `500 { "status": "fail", "message": "Error from the Database while updating trip" }`

### PATCH /admin/trips/:id/visibility (Admin JWT)

Shows or hides a trip on the public website.

**Request body**

```json
{ "isVisible": false }
```

**Response: 200 OK**

```json
{
  "status": "success",
  "message": "Trip visibility updated successfully",
  "data": { "...trip object with itinerary..." },
  "meta": null
}
```

**Errors**
- `400 { "status": "fail", "message": "Invalid trip ID" }`
- `400 { "status": "fail", "message": "isVisible must be a boolean" }`
- `404 { "status": "fail", "message": "Trip not found" }`
- `500 { "status": "fail", "message": "Error from the Database while updating trip visibility" }`

### DELETE /admin/trips/:id (Admin JWT)

Permanently deletes the trip. Its itinerary is removed with it. Bookings for the trip are removed too, because the foreign key cascades.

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

All hotel endpoints require an Admin JWT. Hotels are linked to trips through `hotelId`.

Hotel object shape:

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

### GET /admin/hotels (Admin JWT)

**Query parameters (optional)**: `page` (default `1`), `limit` (default `10`, maximum `100`)

**Response: 200 OK**

```json
{
  "status": "success",
  "message": "Hotels fetched successfully",
  "data": [ { "...hotel object..." } ],
  "meta": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 }
}
```

**Errors**
- `500 { "status": "fail", "message": "Error from the Database while getting hotels" }`

### POST /admin/hotels (Admin JWT)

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
| `city` | no | string, up to 100 characters |
| `country` | no | string, up to 100 characters |
| `address` | no | string, up to 1000 characters |
| `stars` | no | integer from 1 to 5 |
| `description` | no | string, up to 5000 characters |
| `imageUrl` | no | string, up to 2000 characters |

Optional string fields are trimmed, and an empty string is stored as `null`.

**Response: 201 Created**

```json
{
  "status": "success",
  "message": "Hotel created successfully",
  "data": { "...hotel object..." },
  "meta": null
}
```

**Errors**
- `400 { "status": "fail", "message": "..." }`: the message names the invalid field.
- `500 { "status": "fail", "message": "Error from the Database while creating hotel" }`

### PUT /admin/hotels/:id (Admin JWT)

Replaces the hotel. Send the full object with the same body as POST. Optional fields that are left out are set to `null`.

**Response: 200 OK**

```json
{
  "status": "success",
  "message": "Hotel updated successfully",
  "data": { "...updated hotel object..." },
  "meta": null
}
```

**Errors**
- `400 { "status": "fail", "message": "Invalid hotel ID" }`
- `400 { "status": "fail", "message": "..." }`: validation error, same as POST.
- `404 { "status": "fail", "message": "Hotel not found" }`
- `500 { "status": "fail", "message": "Error from the Database while updating hotel" }`

### DELETE /admin/hotels/:id (Admin JWT)

Deletes the hotel. Trips that used it keep existing, and their `hotel_id` is set to `null`.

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

### POST /booking (JWT)

Creates a booking for the logged-in user. The booking is linked to the user ID from the token.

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
| `fullName` | yes | string, 1 to 150 characters |
| `email` | yes | valid email, up to 255 characters |
| `phone` | yes | string, up to 30 characters |
| `travelersCount` | no | positive integer, default `1` |
| `travelDate` | no | `YYYY-MM-DD` |
| `notes` | no | string |

The endpoint does not check whether the trip is visible. A hidden trip can still be booked if its ID is known.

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

**Request**: `GET /booking/101`, with `Authorization: Bearer <JWT>`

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

### Admin bookings: Not implemented yet

Planned:
- `GET /admin/bookings` (list with status filter)
- `GET /admin/bookings/:id`
- `PATCH /admin/bookings/:id/status`, with allowed statuses `New`, `Contacted`, `Confirmed`, `Cancelled`

The database already has the `status` column and the `booking_status` enum.

---

## 07. Reviews

### GET /reviews/:tripId (Public)

Returns visible reviews for a trip, newest first.

**Request**: `GET /reviews/1`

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

Requires a logged-in user. Rate limiting is not implemented yet.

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
| `name` | yes | non-empty string, up to 100 characters |
| `rating` | yes | integer from 1 to 5 |
| `comment` | yes | non-empty string |

**Response: 201 Created**

```json
{
  "status": "success",
  "message": "Review added successfully",
  "data": {
    "id": 7,
    "trip_id": 1,
    "reviewer_name": "Sara",
    "rating": 5,
    "comment": "Amazing trip!",
    "is_visible": true,
    "created_at": "2026-11-20T08:00:00.000Z"
  },
  "meta": null
}
```

**Errors**
- `400 { "status": "fail", "message": "..." }`: validation error.
- `401 { "status": "fail", "message": "unauthorized" }`
- `404 { "status": "fail", "message": "Trip not found" }`
- `500 { "status": "fail", "message": "Error from the Database while adding review" }`

### GET /admin/reviews (Admin JWT)

Lists all reviews, visible and hidden, for moderation.

**Query parameters (optional)**
- `page`: default `1`
- `limit`: default `10`, maximum `100`
- `isVisible`: `true` or `false` to filter. Any other value is ignored.

**Response: 200 OK**

```json
{
  "status": "success",
  "message": "Reviews fetched successfully",
  "data": [
    {
      "id": 7,
      "trip_id": 1,
      "trip_title": "Sharm Weekend",
      "reviewer_name": "Sara",
      "rating": 5,
      "comment": "Amazing trip!",
      "is_visible": true,
      "created_at": "2026-11-20T08:00:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 }
}
```

**Errors**
- `500 { "status": "fail", "message": "Error from the Database while getting reviews" }`

### PATCH /admin/reviews/:id/visibility (Admin JWT)

Hides or shows a review on the public website.

**Request body**

```json
{ "isVisible": false }
```

**Response: 200 OK**

```json
{
  "status": "success",
  "message": "Review visibility updated successfully",
  "data": {
    "id": 7,
    "trip_id": 1,
    "reviewer_name": "Sara",
    "rating": 5,
    "comment": "Amazing trip!",
    "is_visible": false,
    "created_at": "2026-11-20T08:00:00.000Z"
  },
  "meta": null
}
```

**Errors**
- `400 { "status": "fail", "message": "Invalid review ID" }`
- `400 { "status": "fail", "message": "isVisible must be a boolean" }`
- `404 { "status": "fail", "message": "Review not found" }`
- `500 { "status": "fail", "message": "Error from the Database while updating review visibility" }`

### DELETE /admin/reviews/:id (Admin JWT)

Permanently deletes a review.

**Response: 200 OK**

```json
{
  "status": "success",
  "message": "Review deleted successfully",
  "data": { "id": 7 },
  "meta": null
}
```

**Errors**
- `400 { "status": "fail", "message": "Invalid review ID" }`
- `404 { "status": "fail", "message": "Review not found" }`
- `500 { "status": "fail", "message": "Error from the Database while deleting review" }`

---

## 08. Company Info: Not implemented yet

The `company_info` table exists in the schema, and the seed inserts a row, but no endpoints are wired yet.

Planned:
- `GET /company` (Public): About Us text, WhatsApp number, email, phone, address.
- `PUT /admin/company` (Admin JWT): updates the company profile and triggers the chatbot knowledge base sync.

---

## 09. AI Chatbot: Not implemented yet

Planned, with no code written yet. The contract below comes from the Whimsical design board, which is the reference for this section.

- `POST /chat` (Public, rate-limited): sends a customer message to the AI assistant and gets a reply.

  Request:
  ```json
  { "message": "What trips do you have in Luxor?", "sessionId": "abc-123" }
  ```

  Response: 200 OK
  ```json
  {
    "status": "success",
    "message": "Reply generated successfully",
    "data": {
      "reply": "We have a 5-day Luxor trip.",
      "handoffToWhatsApp": false,
      "whatsappUrl": null
    },
    "meta": null
  }
  ```

- `POST /admin/chatbot/refresh` (Admin JWT): re-chunks and re-embeds trips, hotels, and company info into the vector store when admin content changes.

  Response: 200 OK
  ```json
  {
    "status": "success",
    "message": "Knowledge base refreshed successfully",
    "data": { "chunksUpdated": 42 },
    "meta": null
  }
  ```

The placeholder table `kb_chunks` is defined in `schema/03_chatbot_kb.sql`. It needs `pgvector` and is not used yet. Trip and hotel create/update endpoints are also meant to sync the knowledge base when this is built.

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
| POST | /booking | JWT | Done |
| GET | /booking/:id | Owner or Admin | Done |
| GET | /admin/bookings | Admin | Planned |
| GET | /admin/bookings/:id | Admin | Planned |
| PATCH | /admin/bookings/:id/status | Admin | Planned |
| GET | /reviews/:tripId | Public | Done |
| POST | /reviews | JWT | Done |
| GET | /admin/reviews | Admin | Done |
| PATCH | /admin/reviews/:id/visibility | Admin | Done |
| DELETE | /admin/reviews/:id | Admin | Done |
| GET | /company | Public | Planned |
| PUT | /admin/company | Admin | Planned |
| POST | /chat | Public | Planned (chatbot, not implemented) |
| POST | /admin/chatbot/refresh | Admin | Planned (chatbot, not implemented) |