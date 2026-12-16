import { con } from "../../db.js"
import { logger } from "../../utils/logger.js"

const MAX_LIMIT = 100

const isPositiveInt = (value) => Number.isInteger(value) && value > 0

function optionalString(value, maxLength, fieldName) {
  if (value === undefined || value === null) {
    return { value: null }
  }
  if (typeof value !== "string") {
    return { error: `${fieldName} must be a string` }
  }
  const trimmed = value.trim()
  if (trimmed.length > maxLength) {
    return { error: `${fieldName} must be at most ${maxLength} characters` }
  }
  return { value: trimmed || null }
}

function parseHotelBody(body) {
  if (!body || typeof body !== "object") {
    return { error: "Request body must be a JSON object" }
  }

  const name = typeof body.name === "string" ? body.name.trim() : ""
  if (!name || name.length > 150) {
    return { error: "name is required and must be at most 150 characters" }
  }

  const city = optionalString(body.city, 100, "city")
  if (city.error) return { error: city.error }

  const country = optionalString(body.country, 100, "country")
  if (country.error) return { error: country.error }

  const address = optionalString(body.address, 1000, "address")
  if (address.error) return { error: address.error }

  const description = optionalString(body.description, 5000, "description")
  if (description.error) return { error: description.error }

  const imageUrl = optionalString(body.imageUrl, 2000, "imageUrl")
  if (imageUrl.error) return { error: imageUrl.error }

  let stars = null
  if (body.stars !== undefined && body.stars !== null) {
    stars = Number(body.stars)
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
      return { error: "stars must be an integer between 1 and 5" }
    }
  }

  return {
    data: {
      name,
      city: city.value,
      country: country.value,
      address: address.value,
      stars,
      description: description.value,
      imageUrl: imageUrl.value
    }
  }
}

export async function getAllHotels(req, res) {
  const page = Math.max(parseInt(req.query.page) || 1, 1)
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), MAX_LIMIT)
  const offset = (page - 1) * limit

  try {
    const listResult = await con.query(
      `SELECT * FROM hotels ORDER BY id ASC LIMIT $1 OFFSET $2`,
      [limit, offset]
    )

    const countResult = await con.query(`SELECT COUNT(*)::int AS total FROM hotels`)
    const total = countResult.rows[0].total

    return res.status(200).send({
      status: "success",
      message: "Hotels fetched successfully",
      data: listResult.rows,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (err) {
    logger.error("Error from the Database while getting hotels", err)
    return res.status(500).send({ status: "fail", message: "Error from the Database while getting hotels" })
  }
}

export async function addHotel(req, res) {
  const { data, error } = parseHotelBody(req.body)
  if (error) {
    return res.status(400).send({ status: "fail", message: error })
  }

  try {
    const insertResult = await con.query(
      `INSERT INTO hotels (name, city, country, address, stars, description, image_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [data.name, data.city, data.country, data.address, data.stars, data.description, data.imageUrl]
    )

    return res.status(201).send({
      status: "success",
      message: "Hotel created successfully",
      data: insertResult.rows[0],
      meta: null
    })
  } catch (err) {
    logger.error("Error from the Database while creating hotel", err)
    return res.status(500).send({ status: "fail", message: "Error from the Database while creating hotel" })
  }
}

export async function updateHotel(req, res) {
  const id = Number(req.params.id)
  if (!isPositiveInt(id)) {
    return res.status(400).send({ status: "fail", message: "Invalid hotel ID" })
  }

  const { data, error } = parseHotelBody(req.body)
  if (error) {
    return res.status(400).send({ status: "fail", message: error })
  }

  try {
    const updateResult = await con.query(
      `UPDATE hotels
       SET name = $1,
           city = $2,
           country = $3,
           address = $4,
           stars = $5,
           description = $6,
           image_url = $7
       WHERE id = $8
       RETURNING *`,
      [data.name, data.city, data.country, data.address, data.stars, data.description, data.imageUrl, id]
    )

    if (updateResult.rowCount === 0) {
      return res.status(404).send({ status: "fail", message: "Hotel not found" })
    }

    return res.status(200).send({
      status: "success",
      message: "Hotel updated successfully",
      data: updateResult.rows[0],
      meta: null
    })
  } catch (err) {
    logger.error("Error from the Database while updating hotel", err)
    return res.status(500).send({ status: "fail", message: "Error from the Database while updating hotel" })
  }
}

export async function deleteHotel(req, res) {
  const id = Number(req.params.id)
  if (!isPositiveInt(id)) {
    return res.status(400).send({ status: "fail", message: "Invalid hotel ID" })
  }

  try {
    const deleteResult = await con.query(
      "DELETE FROM hotels WHERE id = $1 RETURNING id",
      [id]
    )

    if (deleteResult.rowCount === 0) {
      return res.status(404).send({ status: "fail", message: "Hotel not found" })
    }

    return res.status(200).send({
      status: "success",
      message: "Hotel deleted successfully",
      data: { id },
      meta: null
    })
  } catch (err) {
    logger.error("Error from the Database while deleting hotel", err)
    return res.status(500).send({ status: "fail", message: "Error from the Database while deleting hotel" })
  }
}