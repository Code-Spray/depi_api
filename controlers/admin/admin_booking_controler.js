import { con } from "../../db.js"
import { logger } from "../../utils/logger.js"

const MAX_LIMIT = 100
const BOOKING_STATUSES = ["New", "Contacted", "Confirmed", "Cancelled"]

const isPositiveInt = (value) => Number.isInteger(value) && value > 0

export async function getAllBookings(req, res) {
  const page = Math.max(parseInt(req.query.page) || 1, 1)
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), MAX_LIMIT)
  const offset = (page - 1) * limit

  const values = []
  let where = ""
  if (req.query.status !== undefined) {
    if (!BOOKING_STATUSES.includes(req.query.status)) {
      return res.status(400).send({
        status: "fail",
        message: `status must be one of: ${BOOKING_STATUSES.join(", ")}`
      })
    }
    values.push(req.query.status)
    where = `WHERE b.status = $${values.length}`
  }

  try {
    const listResult = await con.query(
      `SELECT b.id, b.trip_id, t.title AS trip_title, b.user_id, b.full_name,
              b.email, b.phone, b.travelers, b.preferred_date, b.status, b.created_at
       FROM bookings b
       JOIN trips t ON t.id = b.trip_id
       ${where}
       ORDER BY b.created_at DESC
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, limit, offset]
    )

    const countResult = await con.query(
      `SELECT COUNT(*)::int AS total FROM bookings b ${where}`,
      values
    )

    const total = countResult.rows[0].total
    return res.status(200).send({
      status: "success",
      message: "Bookings fetched successfully",
      data: listResult.rows,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (err) {
    logger.error("Error from the Database while getting admin bookings", err)
    return res.status(500).send({ status: "fail", message: "Error from the Database while getting bookings" })
  }
}

export async function getAdminBookingById(req, res) {
  const id = Number(req.params.id)
  if (!isPositiveInt(id)) {
    return res.status(400).send({ status: "fail", message: "Invalid booking ID" })
  }

  try {
    const result = await con.query(
      `SELECT b.id, b.user_id, b.status, b.full_name, b.email, b.phone,
              b.travelers, b.preferred_date, b.notes, b.created_at, b.updated_at,
              JSON_BUILD_OBJECT(
                'id', t.id,
                'title', t.title,
                'price', t.price
              ) AS trip
       FROM bookings b
       JOIN trips t ON t.id = b.trip_id
       WHERE b.id = $1`,
      [id]
    )

    if (result.rowCount === 0) {
      return res.status(404).send({ status: "fail", message: "Booking not found" })
    }

    const booking = result.rows[0]
    return res.status(200).send({
      status: "success",
      message: "Booking fetched successfully",
      data: {
        id: booking.id,
        userId: booking.user_id,
        status: booking.status,
        createdAt: booking.created_at,
        updatedAt: booking.updated_at,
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
    logger.error("Error from the Database while getting admin booking", err)
    return res.status(500).send({ status: "fail", message: "Error from the Database while getting booking" })
  }
}

export async function updateBookingStatus(req, res) {
  const id = Number(req.params.id)
  if (!isPositiveInt(id)) {
    return res.status(400).send({ status: "fail", message: "Invalid booking ID" })
  }

  const newStatus = req.body?.status
  if (!BOOKING_STATUSES.includes(newStatus)) {
    return res.status(400).send({
      status: "fail",
      message: `status must be one of: ${BOOKING_STATUSES.join(", ")}`
    })
  }

  try {
    const updateResult = await con.query(
      `UPDATE bookings
       SET status = $1
       WHERE id = $2
       RETURNING id, status`,
      [newStatus, id]
    )

    if (updateResult.rowCount === 0) {
      return res.status(404).send({ status: "fail", message: "Booking not found" })
    }

    return res.status(200).send({
      status: "success",
      message: "Booking status updated successfully",
      data: updateResult.rows[0],
      meta: null
    })
  } catch (err) {
    logger.error("Error from the Database while updating booking status", err)
    return res.status(500).send({ status: "fail", message: "Error from the Database while updating booking status" })
  }
}