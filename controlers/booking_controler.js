import { con } from "../db.js"

export async function createBooking(req, res) {
  const data = req.bookingData
  const userId = req.user.id

  try {
    const tripCheck = await con.query("SELECT id FROM trips WHERE id = $1", [data.tripId])
    if (tripCheck.rowCount === 0) {
      return res.status(404).send({ status: "fail", message: "Trip not found" })
    }

    const insertq = `
      INSERT INTO bookings (trip_id, user_id, full_name, email, phone, travelers, preferred_date, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, status
    `
    const values = [
      data.tripId,
      userId,
      data.fullName,
      data.email,
      data.phone,
      data.travelers,
      data.preferredDate,
      data.notes
    ]

    const result = await con.query(insertq, values)
    return res.status(201).send({
      status: "success",
      message: "Booking request received",
      data: {
        bookingId: result.rows[0].id,
        status: result.rows[0].status
      },
      meta: null
    })
  } catch (err) {
    console.log("Error from the Database while creating booking: ", err)
    return res.status(500).send({ message: "Error from the Database while creating booking" })
  }
}

export async function getBookingById(req, res) {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).send({ status: "fail", message: "Invalid booking ID" })
  }

  try {
    const selectq = `
      SELECT
        b.id,
        b.user_id,
        b.status,
        b.full_name,
        b.email,
        b.phone,
        b.travelers,
        b.preferred_date,
        b.notes,
        b.created_at,
        JSON_BUILD_OBJECT(
          'id', t.id,
          'title', t.title,
          'price', t.price
        ) AS trip
      FROM bookings b
      JOIN trips t ON t.id = b.trip_id
      WHERE b.id = $1
    `
    const result = await con.query(selectq, [id])
    if (result.rowCount === 0) {
      return res.status(404).send({ status: "fail", message: "Booking not found" })
    }

    const booking = result.rows[0]
    if (req.user.role !== "admin" && booking.user_id !== req.user.id) {
      return res.status(403).send({ status: "fail", message: "Forbidden" })
    }

    return res.status(200).send({
      status: "success",
      message: "Booking fetched successfully",
      data: {
        id: booking.id,
        userId: booking.user_id,
        status: booking.status,
        createdAt: booking.created_at,
        trip: booking.trip,
        fullName: booking.full_name,
        email: booking.email,
        phone: booking.phone,
        travelersCount: booking.travelers,
        travelDate: booking.preferred_date,
        notes: booking.notes
      },
      meta: null
    })
  } catch (err) {
    console.log("Error from the Database while getting booking: ", err)
    return res.status(500).send({ message: "Error from the Database while getting booking" })
  }
}
