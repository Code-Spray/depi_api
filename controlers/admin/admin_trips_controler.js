import { con } from "../../db.js"
import { logger } from "../../utils/logger.js"

const MAX_LIMIT = 100

const itinerarySql = `
  COALESCE(
    (
      SELECT JSON_AGG(
        JSON_BUILD_OBJECT(
          'id', ti.id,
          'day_number', ti.day_number,
          'title', ti.title,
          'description', ti.description
        ) ORDER BY ti.day_number ASC
      )
      FROM trip_itinerary ti
      WHERE ti.trip_id = t.id
    ),
    '[]'::json
  ) AS itinerary
`

const isPositiveInt = (value) => Number.isInteger(value) && value > 0

function parseTripBody(body) {  // will go to a middleware but leave it hear now
  if (!body || typeof body !== "object") {
    return { error: "Request body must be a JSON object" }
  }

  const title = typeof body.title === "string" ? body.title.trim() : ""
  if (!title || title.length > 200) {
    return { error: "title is required and must be at most 200 characters" }
  }

  const destination = typeof body.destination === "string" ? body.destination.trim() : ""
  if (!destination || destination.length > 150) {
    return { error: "destination is required and must be at most 150 characters" }
  }

  if (body.price === undefined || body.price === null || body.price === "") {
    return { error: "price is required" }
  }
  const price = Number(body.price)
  if (!Number.isFinite(price) || price < 0) {
    return { error: "price must be a number greater than or equal to 0" }
  }

  const durationDays = Number(body.durationDays)
  if (!isPositiveInt(durationDays)) {
    return { error: "durationDays must be a positive integer" }
  }

  if (body.description != null && typeof body.description !== "string") {
    return { error: "description must be a string" }
  }
  if (body.imageUrl != null && typeof body.imageUrl !== "string") {
    return { error: "imageUrl must be a string" }
  }

  let hotelId = null
  if (body.hotelId != null) {
    hotelId = Number(body.hotelId)
    if (!isPositiveInt(hotelId)) {
      return { error: "hotelId must be a positive integer" }
    }
  }

  let isVisible
  if (body.isVisible !== undefined) {
    if (typeof body.isVisible !== "boolean") {
      return { error: "isVisible must be a boolean" }
    }
    isVisible = body.isVisible
  }

  let itinerary
  if (body.itinerary !== undefined) {
    if (!Array.isArray(body.itinerary)) {
      return { error: "itinerary must be an array" }
    }
    const seenDays = new Set()
    itinerary = []
    for (const item of body.itinerary) {
      const dayNumber = Number(item?.dayNumber)
      if (!isPositiveInt(dayNumber)) {
        return { error: "every itinerary item needs a positive integer dayNumber" }
      }
      if (seenDays.has(dayNumber)) {
        return { error: `itinerary has duplicate dayNumber ${dayNumber}` }
      }
      seenDays.add(dayNumber)

      const itemTitle = typeof item.title === "string" ? item.title.trim() : ""
      if (!itemTitle || itemTitle.length > 200) {
        return { error: "every itinerary item needs a title of at most 200 characters" }
      }
      if (item.description != null && typeof item.description !== "string") {
        return { error: "itinerary description must be a string" }
      }

      itinerary.push({
        dayNumber,
        title: itemTitle,
        description: item.description ?? null
      })
    }
  }

  return {
    data: {
      title,
      destination,
      description: body.description ?? null,
      price,
      durationDays,
      imageUrl: body.imageUrl ?? null,
      hotelId,
      isVisible,
      itinerary
    }
  }
}

async function hotelExists(client, hotelId) {
  const result = await client.query("SELECT id FROM hotels WHERE id = $1", [hotelId])
  return result.rowCount > 0
}

async function insertItinerary(client, tripId, itinerary) {
  for (const item of itinerary) {
    await client.query(
      `INSERT INTO trip_itinerary (trip_id, day_number, title, description)
       VALUES ($1, $2, $3, $4)`,
      [tripId, item.dayNumber, item.title, item.description]
    )
  }
}

async function fetchTripWithItinerary(tripId) {
  const result = await con.query(
    `SELECT t.*, ${itinerarySql}
     FROM trips t
     WHERE t.id = $1`,
    [tripId]
  )
  return result.rows[0] ?? null
}

export async function getAllTrips(req, res) {
  const page = Math.max(parseInt(req.query.page) || 1, 1)
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), MAX_LIMIT)
  const offset = (page - 1) * limit

  const values = []
  let where = ""
  if (req.query.isVisible === "true" || req.query.isVisible === "false") {
    values.push(req.query.isVisible === "true")
    where = `WHERE t.is_visible = $${values.length}`
  }

  try {
    const listResult = await con.query(
      `SELECT t.*, ${itinerarySql}
       FROM trips t
       ${where}
       ORDER BY t.id ASC
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, limit, offset]
    )

    const countResult = await con.query(
      `SELECT COUNT(*)::int AS total FROM trips t ${where}`,
      values
    )

    const total = countResult.rows[0].total
    return res.status(200).send({
      status: "success",
      message: "Trips fetched successfully",
      data: listResult.rows,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    logger.error("Error from the Database while getting admin trips", error)
    return res.status(500).send({ status: "fail", message: "Error from the Database while getting trips" })
  }
}

export async function addTrip(req, res) {
  const { data, error } = parseTripBody(req.body)
  if (error) {
    return res.status(400).send({ status: "fail", message: error })
  }

  const client = await con.connect()
  try {
    if (data.hotelId !== null && !(await hotelExists(client, data.hotelId))) {
      return res.status(400).send({ status: "fail", message: "hotelId does not match any hotel" })
    }

    await client.query("BEGIN")

    const insertResult = await client.query(
      `INSERT INTO trips
         (title, destination, description, price, duration_days, image_url, hotel_id, is_visible)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        data.title,
        data.destination,
        data.description,
        data.price,
        data.durationDays,
        data.imageUrl,
        data.hotelId,
        data.isVisible ?? true
      ]
    )

    const tripId = insertResult.rows[0].id
    await insertItinerary(client, tripId, data.itinerary ?? [])
    await client.query("COMMIT")

    const trip = await fetchTripWithItinerary(tripId)
    return res.status(201).send({
      status: "success",
      message: "Trip created successfully",
      data: trip,
      meta: null
    })
  } catch (err) {
    await client.query("ROLLBACK")
    logger.error("Error from the Database while creating trip", err)
    return res.status(500).send({ status: "fail", message: "Error from the Database while creating trip" })
  } finally {
    client.release()
  }
}

export async function updateTrip(req, res) {
  const id = Number(req.params.id)
  if (!isPositiveInt(id)) {
    return res.status(400).send({ status: "fail", message: "Invalid trip ID" })
  }

  const { data, error } = parseTripBody(req.body)
  if (error) {
    return res.status(400).send({ status: "fail", message: error })
  }

  const client = await con.connect()
  try {
    if (data.hotelId !== null && !(await hotelExists(client, data.hotelId))) {
      return res.status(400).send({ status: "fail", message: "hotelId does not match any hotel" })
    }

    await client.query("BEGIN")

    const updateResult = await client.query(
      `UPDATE trips
       SET title = $1,
           destination = $2,
           description = $3,
           price = $4,
           duration_days = $5,
           image_url = $6,
           hotel_id = $7,
           is_visible = COALESCE($8, is_visible)
       WHERE id = $9
       RETURNING id`,
      [
        data.title,
        data.destination,
        data.description,
        data.price,
        data.durationDays,
        data.imageUrl,
        data.hotelId,
        data.isVisible ?? null,
        id
      ]
    )

    if (updateResult.rowCount === 0) {
      await client.query("ROLLBACK")
      return res.status(404).send({ status: "fail", message: "Trip not found" })
    }

    // Itinerary is replaced only when the request sends one.
    if (data.itinerary !== undefined) {
      await client.query("DELETE FROM trip_itinerary WHERE trip_id = $1", [id])
      await insertItinerary(client, id, data.itinerary)
    }

    await client.query("COMMIT")

    const trip = await fetchTripWithItinerary(id)
    return res.status(200).send({
      status: "success",
      message: "Trip updated successfully",
      data: trip,
      meta: null
    })
  } catch (err) {
    await client.query("ROLLBACK")
    logger.error("Error from the Database while updating trip", err)
    return res.status(500).send({ status: "fail", message: "Error from the Database while updating trip" })
  } finally {
    client.release()
  }
}


export async function updateTripVisibility(req, res) {
  const id = Number(req.params.id)
  if (!isPositiveInt(id)) {
    return res.status(400).send({ status: "fail", message: "Invalid trip ID" })
  }

  const isVisible = req.body?.isVisible
  if (typeof isVisible !== "boolean") {
    return res.status(400).send({ status: "fail", message: "isVisible must be a boolean" })
  }

  try {
    const updateResult = await con.query(
      "UPDATE trips SET is_visible = $1 WHERE id = $2 RETURNING id",
      [isVisible, id]
    )

    if (updateResult.rowCount === 0) {
      return res.status(404).send({ status: "fail", message: "Trip not found" })
    }

    const trip = await fetchTripWithItinerary(id)
    return res.status(200).send({
      status: "success",
      message: "Trip visibility updated successfully",
      data: trip,
      meta: null
    })
  } catch (err) {
    logger.error("Error from the Database while updating trip visibility", err)
    return res.status(500).send({ status: "fail", message: "Error from the Database while updating trip visibility" })
  }
}

export async function deleteTrip(req, res) {
  const id = Number(req.params.id)
  if (!isPositiveInt(id)) {
    return res.status(400).send({ status: "fail", message: "Invalid trip ID" })
  }

  try {
    const deleteResult = await con.query(
      "DELETE FROM trips WHERE id = $1 RETURNING id",
      [id]
    )

    if (deleteResult.rowCount === 0) {
      return res.status(404).send({ status: "fail", message: "Trip not found" })
    }

    return res.status(200).send({
      status: "success",
      message: "Trip deleted successfully",
      data: { id },
      meta: null
    })
  } catch (err) {
    logger.error("Error from the Database while deleting trip", err)
    return res.status(500).send({ status: "fail", message: "Error from the Database while deleting trip" })
  }
}