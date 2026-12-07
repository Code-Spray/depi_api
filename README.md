# Travel Agency API

Backend for the Travel Agency website (customer portal and admin dashboard).

- **Stack:** Node.js, Express 5, PostgreSQL (`pg`), JWT (`jsonwebtoken`), bcrypt, validator
- **Format:** JSON (`application/json`)
- **Auth:** Bearer JWT in the `Authorization` header, valid for 2 hours

## Setup

Create a `.env` file in the project root:

```
databaseUrl=postgres://user:password@host:5432/database
secret=your_jwt_secret
port=3000
```

Create the schema on a new database, then load the seed data (optional):

```
psql "$databaseUrl" -f schema/01_schema.sql
psql "$databaseUrl" -f schema/02_seed.sql
```

Run the server:

```
npm install
npm start
```

## Conventions

**Base URL:** `http://localhost:3000` (in Postman: `{{baseUrl}}`)

**Naming:** request and response bodies use camelCase. Trip and itinerary objects returned by the trip endpoints use snake_case from the database (`duration_days`, `image_url`, `is_visible`, `day_number`).

**Response envelope:** most successful responses use:

```json
{ "status": "success", "message": "...", "data": {}, "meta": null }
```

Error responses from the trip, booking, and admin endpoints use `{ "status": "fail", "message": "..." }`. The auth and user endpoints return `{ "message": "..." }` on errors. Server errors (500) from the auth, user, and booking endpoints return `{ "message": "..." }`.

**Authorization:**

| Level | Meaning | Failure response |
|---|---|---|
| Public | No token needed | n/a |
| JWT | Valid token required | `401 { "status": "fail", "message": "unauthorized" }` |
| Admin JWT | Valid token with `role: "admin"` | `403 { "status": "fail", "message": "Forbidden: Admins only" }` |
| Owner or Admin | Valid token, and the resource belongs to the user or the user is admin | `403 { "status": "fail", "message": "Forbidden" }` |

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
- All four fields are required, must be non-empty strings.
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
- `400 { "message": "..." }` when validation fails (the message names the field).
- `409 { "message": "The username or email already exists" }`
- `500 { "message": "..." }` on server or database errors.

### POST /auth/login (Public)

**Request body**

```json
{
  "username": "marwan",
  "password": "P@ss1"
}
```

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
- `400 { "message": "..." }` when `username` or `password` is missing.
- `401 { "message": "the username or password is Incorrect" }`
- `500 { "message": "Error from the Database while logging in" }`

### POST /auth/logout (Public): Not implemented yet

Planned. Until then, the client should delete the token.

---

## 02. Users

### GET /user/:id (JWT, owner or admin)

Note the path is `/user`, not `/users`.

**Request**

- URL: `GET /user/12`
- Header: `Authorization: Bearer <JWT>`

**Response: 200 OK**

This endpoint returns the user row directly, without the envelope:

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
- `403 { "message": "Forbidden" }` when the user is not the owner and not admin.
- `404 { "message": "User not found" }`
- `500 { "message": "Error from the Database while getting the user" }`

---

## 03. Trips (Public)

Public endpoints return only trips where `is_visible = true`.

Each trip object has this shape:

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

`price` is returned as a string because PostgreSQL `NUMERIC` values come back as strings.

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
- `500 { "message": "Error from the Database while getting the trips" }`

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
- `404 { "status": "fail", "message": "Trip not found" }`: also returned for hidden trips, so visitors cannot tell that a hidden trip exists.
- `500 { "message": "Error from the Database while getting the trip" }`

---

## 04. Trips (Admin)

All admin endpoints require an Admin JWT.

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
| `imageUrl` | no | string (a single URL, not an array) |
| `hotelId` | no | positive integer. Must match an existing hotel. |
| `isVisible` | no | boolean, default `true` |
| `itinerary` | no | array. Each item needs a unique positive integer `dayNumber` and a `title` of up to 200 characters. `description` is optional. |

**Response: 201 Created**

```json
{
  "status": "success",
  "message": "Trip created successfully",
  "data": { "...trip object with itinerary..." },
  "meta": null
}
```

The trip and its itinerary are saved in one transaction, so a failed itinerary item leaves no trip behind.

**Errors**
- `400 { "status": "fail", "message": "..." }`: the message names the first invalid field, or `hotelId does not match any hotel`.
- `500 { "status": "fail", "message": "Error from the Database while creating trip" }`

### PUT /admin/trips/:id (Admin JWT)

Updates a trip. All the main fields are replaced with the values in the body, so send the full object.

**Request**: `PUT /admin/trips/1`, with the same body as POST.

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

### PATCH /admin/trips/:id/visibility: Not implemented yet

Planned. For now, use `PUT /admin/trips/:id` with `isVisible`.

### DELETE /admin/trips/:id: Not implemented yet

Planned.

---

## 05. Bookings

### POST /booking (JWT)

Creates a booking for the logged-in user.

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

Note: the booking endpoint does not check whether the trip is visible. A hidden trip can still be booked if its ID is known.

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
- `403 { "status": "fail", "message": "Forbidden" }`
- `404 { "status": "fail", "message": "Booking not found" }`
- `500 { "message": "Error from the Database while getting booking" }`

### Admin bookings: Not implemented yet

Planned: `GET /admin/bookings`, `GET /admin/bookings/:id`, `PATCH /admin/bookings/:id/status`. Allowed statuses: `New`, `Contacted`, `Confirmed`, `Cancelled`.

---

## 06. Reviews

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
- `404 { "status": "fail", "message": "Trip not found" }`
- `500 { "message": "Error from the Database while adding review" }`

### Admin reviews: Not implemented yet

Planned: `GET /admin/reviews`, `PATCH /admin/reviews/:id/visibility`, `DELETE /admin/reviews/:id`.

---

## 07. Hotels, Company Info, Chatbot: Not implemented yet

Planned:
- `GET /admin/hotels`, `POST /admin/hotels`, `PUT /admin/hotels/:id`, `DELETE /admin/hotels/:id`
- `GET /company`, `PUT /admin/company`
- `POST /chat` (public, rate-limited)
- `POST /admin/chatbot/refresh` (admin)

## Endpoint Index

| Method | Endpoint | Access | Status |
|---|---|---|---|
| POST | /auth/signup | Public | Done |
| POST | /auth/login | Public | Done |
| POST | /auth/logout | Public | Planned |
| GET | /user/:id | Owner or Admin | Done |
| GET | /trips | Public | Done |
| GET | /trips/:id | Public | Done |
| GET | /admin/trips | Admin | Done |
| POST | /admin/trips | Admin | Done |
| PUT | /admin/trips/:id | Admin | Done |
| PATCH | /admin/trips/:id/visibility | Admin | Planned |
| DELETE | /admin/trips/:id | Admin | Planned |
| POST | /booking | JWT | Done |
| GET | /booking/:id | Owner or Admin | Done |
| GET | /admin/bookings | Admin | Planned |
| GET | /admin/bookings/:id | Admin | Planned |
| PATCH | /admin/bookings/:id/status | Admin | Planned |
| GET | /reviews/:tripId | Public | Done |
| POST | /reviews | JWT | Done |
| GET | /admin/reviews | Admin | Planned |
| PATCH | /admin/reviews/:id/visibility | Admin | Planned |
| DELETE | /admin/reviews/:id | Admin | Planned |
| GET | /admin/hotels | Admin | Planned |
| POST | /admin/hotels | Admin | Planned |
| PUT | /admin/hotels/:id | Admin | Planned |
| DELETE | /admin/hotels/:id | Admin | Planned |
| GET | /company | Public | Planned |
| PUT | /admin/company | Admin | Planned |
| POST | /chat | Public | Planned |
| POST | /admin/chatbot/refresh | Admin | Planned |

