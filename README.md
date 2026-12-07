# Travel Agency API: Endpoints (Request / Response)

Source: Whimsical board "Travel_project - API Endpoints (Request / Response)"
Format: JSON | Auth: Bearer JWT

Standard response envelope (where used):
```json
{ "status": "success", "message": "...", "data": {}, "meta": null }
```

---

## 01. Authentication & Security

### POST /auth/signup (Public)

**Request (JSON body)**
```json
{
  "name": "Marwan Amr",
  "email": "marwan@example.com",
  "password": "P@ssw0rd123",
  "phone": "01012345678"
}
```

**Response: 201 Created**
```json
{
  "status": "success",
  "message": "User registered successfully",
  "data": { "token": "eyJhbGciOiJIUzI1NiIs...", "userId": 12 },
  "meta": null
}
```

### POST /auth/login (Public)

**Request (JSON body)**
```json
{
  "email": "marwan@example.com",
  "password": "P@ssw0rd123"
}
```

**Response: 200 OK**
```json
{
  "status": "success",
  "message": "Login successful",
  "data": { "token": "eyJhbGciOiJIUzI1NiIs...", "userId": 12 },
  "meta": null
}
```

### POST /auth/logout (Public)

**Request**
- Header: `Authorization: Bearer <JWT>`
- No body

**Response: 200 OK**
```json
{ "status": "success", "message": "Logged out successfully", "data": null, "meta": null }
```

### GET /users/:id (JWT)

**Request**
- URL: `GET /users/12`
- Header: `Authorization: Bearer <JWT>`
- No body

**Response: 200 OK**
```json
{
  "status": "success",
  "message": "User fetched successfully",
  "data": {
    "id": 12,
    "name": "Marwan Amr",
    "email": "marwan@example.com",
    "phone": "01012345678",
    "role": "user",
    "createdAt": "2026-12-02T10:30:00Z"
  },
  "meta": null
}
```

---

## 02. Trips

### GET /trips (Public)

**Request**
- URL: `GET /trips?page=1&limit=10` (query optional)
- No body

**Response: 200 OK**
```json
{
  "status": "success",
  "message": "Trips fetched successfully",
  "data": [
    {
      "id": 1,
      "title": "Luxor & Aswan 5 Days",
      "description": "Explore the temples",
      "destination": "Luxor",
      "price": 8500,
      "duration": "5 days",
      "itinerary": [ { "day": 1, "title": "Arrival", "details": "Nile dinner" } ],
      "images": ["https://.../1.jpg"],
      "hotel": { "id": 3, "name": "Nile Palace", "stars": 5, "address": "Luxor, Egypt" }
    }
  ],
  "meta": { "page": 1, "limit": 10, "total": 48, "totalPages": 5 }
}
```

### GET /trips/:id (Public)

**Request**
- URL: `GET /trips/1`
- No body

**Response: 200 OK**
```json
{
  "status": "success",
  "message": "Trip fetched successfully",
  "data": {
    "id": 1,
    "title": "Luxor & Aswan 5 Days",
    "description": "Explore the temples",
    "destination": "Luxor",
    "price": 8500,
    "duration": "5 days",
    "itinerary": [ { "day": 1, "title": "Arrival", "details": "Nile dinner" } ],
    "images": ["https://.../1.jpg"],
    "hotel": { "id": 3, "name": "Nile Palace", "stars": 5, "address": "Luxor, Egypt" }
  },
  "meta": null
}
```

### GET /admin/trips (Admin JWT)

**Request**
- URL: `GET /admin/trips?page=1&limit=10`
- Header: `Authorization: Bearer <Admin JWT>`
- No body

**Response: 200 OK (visible + hidden + pagination)**
```json
{
  "status": "success",
  "message": "Trips fetched successfully",
  "data": [
    {
      "id": 1,
      "title": "Luxor & Aswan 5 Days",
      "description": "Explore the temples",
      "destination": "Luxor",
      "price": 8500,
      "duration": "5 days",
      "itinerary": [ { "day": 1, "title": "Arrival", "details": "Nile dinner" } ],
      "images": ["https://.../1.jpg"],
      "hotel": { "id": 3, "name": "Nile Palace", "stars": 5, "address": "Luxor, Egypt" },
      "isVisible": true
    }
  ],
  "meta": { "page": 1, "limit": 10, "total": 52, "totalPages": 6 }
}
```

### POST /admin/trips (Admin JWT)

**Request (JSON body)**
- Header: `Authorization: Bearer <Admin JWT>`
```json
{
  "title": "Luxor & Aswan 5 Days",
  "description": "Explore the temples",
  "destination": "Luxor",
  "price": 8500,
  "duration": "5 days",
  "itinerary": [ { "day": 1, "title": "Arrival", "details": "Nile dinner" } ],
  "images": ["https://.../1.jpg"],
  "hotelId": 3,
  "isVisible": true
}
```

**Response: 201 Created**
```json
{
  "status": "success",
  "message": "Trip created successfully",
  "data": { "id": 25, "title": "Luxor & Aswan 5 Days", "destination": "Luxor", "price": 8500, "isVisible": true },
  "meta": null
}
```

### PUT /admin/trips/:id (Admin JWT)

**Request (JSON body)**
- URL: `PUT /admin/trips/25`
- Header: `Authorization: Bearer <Admin JWT>`
```json
{
  "title": "Luxor & Aswan 5 Days",
  "description": "Explore the temples",
  "destination": "Luxor",
  "price": 9000,
  "duration": "5 days",
  "itinerary": [ { "day": 1, "title": "Arrival", "details": "Nile dinner" } ],
  "images": ["https://.../1.jpg"],
  "hotelId": 3,
  "isVisible": true
}
```

**Response: 200 OK**
```json
{
  "status": "success",
  "message": "Trip updated successfully",
  "data": { "id": 25, "title": "Luxor & Aswan 5 Days", "price": 9000, "isVisible": true, "updatedAt": "2026-12-02T12:00:00Z" },
  "meta": null
}
```

### PATCH /admin/trips/:id/visibility (Admin JWT)

**Request (JSON body)**
- URL: `PATCH /admin/trips/25/visibility`
- Header: `Authorization: Bearer <Admin JWT>`
```json
{ "isVisible": false }
```

**Response: 200 OK**
```json
{
  "status": "success",
  "message": "Trip visibility updated",
  "data": { "id": 25, "isVisible": false },
  "meta": null
}
```

### DELETE /admin/trips/:id (Admin JWT)

**Request**
- URL: `DELETE /admin/trips/25`
- Header: `Authorization: Bearer <Admin JWT>`
- No body

**Response: 200 OK**
```json
{ "status": "success", "message": "Trip deleted successfully", "data": null, "meta": null }
```

---

## 03. Hotels

### GET /admin/hotels (Admin JWT)

**Request**
- URL: `GET /admin/hotels?page=1&limit=10`
- Header: `Authorization: Bearer <Admin JWT>`
- No body

**Response: 200 OK (+ pagination)**
```json
{
  "status": "success",
  "message": "Hotels fetched successfully",
  "data": [ { "id": 3, "name": "Nile Palace", "city": "Luxor", "stars": 5, "address": "Luxor, Egypt" } ],
  "meta": { "page": 1, "limit": 10, "total": 12, "totalPages": 2 }
}
```

### POST /admin/hotels (Admin JWT)

**Request (JSON body)**
- Header: `Authorization: Bearer <Admin JWT>`
```json
{
  "name": "Nile Palace",
  "city": "Luxor",
  "address": "Luxor, Egypt",
  "stars": 5,
  "description": "Nile-view hotel",
  "images": ["https://.../h1.jpg"]
}
```

**Response: 201 Created**
```json
{
  "status": "success",
  "message": "Hotel created successfully",
  "data": { "id": 3, "name": "Nile Palace", "city": "Luxor", "stars": 5 },
  "meta": null
}
```

### PUT /admin/hotels/:id (Admin JWT)

**Request (JSON body)**
- URL: `PUT /admin/hotels/3`
- Header: `Authorization: Bearer <Admin JWT>`
```json
{
  "name": "Nile Palace",
  "city": "Luxor",
  "address": "Luxor, Egypt",
  "stars": 4,
  "description": "Nile-view hotel",
  "images": ["https://.../h1.jpg"]
}
```

**Response: 200 OK**
```json
{
  "status": "success",
  "message": "Hotel updated successfully",
  "data": { "id": 3, "name": "Nile Palace", "city": "Luxor", "stars": 4, "updatedAt": "2026-12-02T12:00:00Z" },
  "meta": null
}
```

### DELETE /admin/hotels/:id (Admin JWT)

**Request**
- URL: `DELETE /admin/hotels/3`
- Header: `Authorization: Bearer <Admin JWT>`
- No body

**Response: 200 OK**
```json
{ "status": "success", "message": "Hotel deleted successfully", "data": null, "meta": null }
```

---

## 04. Bookings

### POST /booking (JWT)

**Request (JSON body)**
- Header: `Authorization: Bearer <JWT>`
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

**Response: 201 Created**
```json
{
  "status": "success",
  "message": "Booking request received",
  "data": { "bookingId": 101, "status": "New" },
  "meta": null
}
```

### GET /booking/:id (Admin JWT, or owner JWT)

**Request**
- URL: `GET /booking/101`
- Header: `Authorization: Bearer <JWT>`
- No body

**Response: 200 OK**
```json
{
  "status": "success",
  "message": "Booking fetched successfully",
  "data": {
    "id": 101,
    "userId": 12,
    "status": "New",
    "createdAt": "2026-12-02T09:00:00Z",
    "trip": { "id": 1, "title": "Luxor & Aswan 5 Days", "price": 8500 },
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

### GET /admin/bookings (Admin JWT)

**Request**
- URL: `GET /admin/bookings?status=New&page=1&limit=10`
- Header: `Authorization: Bearer <Admin JWT>`
- No body

**Response: 200 OK (all bookings + pagination)**
```json
{
  "status": "success",
  "message": "Bookings fetched successfully",
  "data": [
    {
      "id": 101,
      "tripTitle": "Luxor & Aswan 5 Days",
      "fullName": "Ahmed Ali",
      "phone": "01098765432",
      "status": "New",
      "createdAt": "2026-12-02T09:00:00Z"
    }
  ],
  "meta": { "page": 1, "limit": 10, "total": 37, "totalPages": 4 }
}
```

### GET /admin/bookings/:id (Admin JWT, or owner JWT)

**Request**
- URL: `GET /admin/bookings/101`
- Header: `Authorization: Bearer <Admin JWT>`
- No body

**Response: 200 OK**
```json
{
  "status": "success",
  "message": "Booking fetched successfully",
  "data": {
    "id": 101,
    "status": "New",
    "createdAt": "2026-12-02T09:00:00Z",
    "trip": { "id": 1, "title": "Luxor & Aswan 5 Days", "price": 8500 },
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

### PATCH /admin/bookings/:id/status (Admin JWT)

**Request (JSON body)**
- URL: `PATCH /admin/bookings/101/status`
- Header: `Authorization: Bearer <Admin JWT>`
```json
{ "status": "Contacted" }
```

Allowed values: `New`, `Contacted`, `Confirmed`, `Cancelled`

**Response: 200 OK**
```json
{
  "status": "success",
  "message": "Booking status updated",
  "data": { "id": 101, "status": "Contacted", "updatedAt": "2026-12-02T12:00:00Z" },
  "meta": null
}
```

---

## 05. Company Info

### GET /company (Public)

**Request**
- URL: `GET /company`
- No body

**Response: 200 OK**
```json
{
  "status": "success",
  "message": "Company info fetched successfully",
  "data": {
    "aboutUs": "We are a travel agency...",
    "whatsappNumber": "+201012345678",
    "email": "info@agency.com",
    "phone": "0225551234",
    "address": "Cairo, Egypt"
  },
  "meta": null
}
```

### PUT /admin/company (Admin JWT)

**Request (JSON body)**
- Header: `Authorization: Bearer <Admin JWT>`
```json
{
  "aboutUs": "We are a travel agency...",
  "whatsappNumber": "+201012345678",
  "email": "info@agency.com",
  "phone": "0225551234",
  "address": "Cairo, Egypt"
}
```

**Response: 200 OK**
```json
{
  "status": "success",
  "message": "Company info updated successfully",
  "data": {
    "aboutUs": "We are a travel agency...",
    "whatsappNumber": "+201012345678",
    "email": "info@agency.com",
    "phone": "0225551234",
    "address": "Cairo, Egypt"
  },
  "meta": null
}
```

---

## 06. Customer Reviews

### GET /reviews (Public)

**Request**
- URL: `GET /reviews?tripId=125&page=1&limit=10`
- No body

**Response: 200 OK (visible only + pagination)**
```json
{
  "status": "success",
  "message": "Reviews fetched successfully",
  "data": [
    { "id": 7, "tripId": 125, "name": "Sara", "rating": 5, "comment": "Amazing trip!", "createdAt": "2026-11-20T08:00:00Z" }
  ],
  "meta": { "page": 1, "limit": 10, "total": 23, "totalPages": 3 }
}
```

### POST /reviews (Public, rate-limited)

**Request (JSON body)**
```json
{
  "tripId": 125,
  "name": "Sara",
  "rating": 5,
  "comment": "Amazing trip!"
}
```

**Response: 201 Created**
```json
{
  "status": "success",
  "message": "Review submitted successfully",
  "data": { "id": 7 },
  "meta": null
}
```

### GET /admin/reviews (Admin JWT)

**Request**
- URL: `GET /admin/reviews?tripId=125&page=1&limit=10`
- Header: `Authorization: Bearer <Admin JWT>`
- No body

**Response: 200 OK (visible + hidden + pagination)**
```json
{
  "status": "success",
  "message": "Reviews fetched successfully",
  "data": [
    { "id": 7, "tripId": 125, "name": "Sara", "rating": 5, "comment": "Amazing trip!", "isVisible": true, "createdAt": "2026-11-20T08:00:00Z" }
  ],
  "meta": { "page": 1, "limit": 10, "total": 31, "totalPages": 4 }
}
```

### PATCH /admin/reviews/:id/visibility (Admin JWT)

**Request (JSON body)**
- URL: `PATCH /admin/reviews/7/visibility`
- Header: `Authorization: Bearer <Admin JWT>`
```json
{ "isVisible": false }
```

**Response: 200 OK**
```json
{
  "status": "success",
  "message": "Review visibility updated",
  "data": { "id": 7, "isVisible": false },
  "meta": null
}
```

### DELETE /admin/reviews/:id (Admin JWT)

**Request**
- URL: `DELETE /admin/reviews/7`
- Header: `Authorization: Bearer <Admin JWT>`
- No body

**Response: 200 OK**
```json
{ "status": "success", "message": "Review deleted successfully", "data": null, "meta": null }
```

---

## 07. AI Chatbot & Knowledge Base (Planned)

> Note on the board: "Not the full version yet!"

### POST /chat (Public + RateLimit)

**Request (JSON body)**
```json
{
  "message": "What trips do you have in Luxor?",
  "sessionId": "abc-123"
}
```

**Response: 200 OK**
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

### POST /admin/chatbot/refresh (Admin JWT)

**Request**
- Header: `Authorization: Bearer <Admin JWT>`
- No body

**Response: 200 OK**
```json
{
  "status": "success",
  "message": "Knowledge base refreshed successfully",
  "data": { "chunksUpdated": 42 },
  "meta": null
}
```

---

## Endpoint Index

| Method | Endpoint | Access |
|---|---|---|
| POST | /auth/signup | Public |
| POST | /auth/login | Public |
| POST | /auth/logout | Public |
| GET | /users/:id | JWT |
| GET | /trips | Public |
| GET | /trips/:id | Public |
| GET | /admin/trips | Admin JWT |
| POST | /admin/trips | Admin JWT |
| PUT | /admin/trips/:id | Admin JWT |
| PATCH | /admin/trips/:id/visibility | Admin JWT |
| DELETE | /admin/trips/:id | Admin JWT |
| GET | /admin/hotels | Admin JWT |
| POST | /admin/hotels | Admin JWT |
| PUT | /admin/hotels/:id | Admin JWT |
| DELETE | /admin/hotels/:id | Admin JWT |
| POST | /booking | JWT |
| GET | /booking/:id | Admin / owner JWT |
| GET | /admin/bookings | Admin JWT |
| GET | /admin/bookings/:id | Admin / owner JWT |
| PATCH | /admin/bookings/:id/status | Admin JWT |
| GET | /company | Public |
| PUT | /admin/company | Admin JWT |
| GET | /reviews | Public |
| POST | /reviews | Public |
| GET | /admin/reviews | Admin JWT |
| PATCH | /admin/reviews/:id/visibility | Admin JWT |
| DELETE | /admin/reviews/:id | Admin JWT |
| POST | /chat | Public + RateLimit |
| POST | /admin/chatbot/refresh | Admin JWT |