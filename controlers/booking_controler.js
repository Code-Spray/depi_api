import { con } from "../db.js"
import { logger } from "../utils/logger.js"

const MAX_LIMIT = 100
const BOOKING_STATUSES = ["New", "Contacted", "Confirmed", "Cancelled"]

export async function getUserBookings(req, res) {
  const userId = req.user.id
  const page = Math.max(parseInt(req.query.page) || 1, 1)
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), MAX_LIMIT)
  const offset = (page - 1) * limit

  const values = [userId]
  let where = "WHERE b.user_id = $1"

  if (req.query.status !== undefined) {
    if (!BOOKING_STATUSES.includes(req.query.status)) {
      return res.status(400).send({
        status: "fail",
        message: `status must be one of: ${BOOKING_STATUSES.join(", ")}`
      })
    }
    values.push(req.query.status)
    where += ` AND b.status = $${values.length}`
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
          'destination', t.destination,
          'price', t.price,
          'duration_days', t.duration_days,
          'image_url', t.image_url
        ) AS trip
      FROM bookings b
      JOIN trips t ON t.id = b.trip_id
      ${where}
      ORDER BY b.created_at DESC
      LIMIT $${values.length + 1} OFFSET $${values.length + 2}
    `
    const result = await con.query(selectq, [...values, limit, offset])

    const countResult = await con.query(
      `SELECT COUNT(*)::int AS total FROM bookings b ${where}`,
      values
    )

    const total = countResult.rows[0].total
    const bookings = result.rows.map((booking) => ({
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
    }))

    return res.status(200).send({
      status: "success",
      message: "Bookings fetched successfully",
      data: bookings,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (err) {
    logger.error("Error from the Database while getting user bookings", err)
    return res.status(500).send({ status: "fail", message: "Error from the Database while getting bookings" })
  }
}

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
    logger.error("Error from the Database while creating booking", err)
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
    logger.error("Error from the Database while getting booking", err)
    return res.status(500).send({ message: "Error from the Database while getting booking" })
  }
}
