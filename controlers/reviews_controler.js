import { con } from "../db.js"
import { logger } from "../utils/logger.js"

export async function addReview(req, res) {
  const tripId = Number(req.body.tripId)
  const rating = Number(req.body.rating)
  const name = typeof req.body.name === "string" ? req.body.name.trim() : ""
  const comment = typeof req.body.comment === "string" ? req.body.comment.trim() : ""

  if (!Number.isInteger(tripId) || tripId <= 0) {
    return res.status(400).send({ status: "fail", message: "Invalid trip ID" })
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).send({ status: "fail", message: "Rating must be an integer between 1 and 5" })
  }
  if (!name) {
    return res.status(400).send({ status: "fail", message: "Name is required" })
  }
  if (!comment) {
    return res.status(400).send({ status: "fail", message: "Comment is required" })
  }

  try {
    const tripCheck = await con.query("SELECT id FROM trips WHERE id = $1", [tripId])
    if (tripCheck.rowCount === 0) {
      return res.status(404).send({ status: "fail", message: "Trip not found" })
    }

    const result = await con.query(
      `INSERT INTO reviews (trip_id, reviewer_name, rating, comment)
       VALUES ($1, $2, $3, $4)
       RETURNING id, trip_id, reviewer_name, rating, comment, is_visible, created_at`,
      [tripId, name, rating, comment]
    )

    return res.status(201).send({
      status: "success",
      message: "Review added successfully",
      data: result.rows[0],
      meta: null
    })
  } catch (err) {
    logger.error("Error from the Database while adding review", err)
    return res.status(500).send({ message: "Error from the Database while adding review" })
  }
}

export async function getTripReviews(req, res) {
  const tripId = Number(req.params.tripId)
  if (!Number.isInteger(tripId) || tripId <= 0) {
    return res.status(400).send({ status: "fail", message: "Invalid trip ID" })
  }

  try {
    const tripCheck = await con.query("SELECT id FROM trips WHERE id = $1", [tripId])
    if (tripCheck.rowCount === 0) {
      return res.status(404).send({ status: "fail", message: "Trip not found" })
    }

    const selectq = `
      SELECT id, trip_id, reviewer_name, rating, comment, created_at
      FROM reviews
      WHERE trip_id = $1 AND is_visible = TRUE
      ORDER BY created_at DESC
    `
    const result = await con.query(selectq, [tripId])

    return res.status(200).send({
      status: "success",
      message: "Trip reviews fetched successfully",
      data: result.rows,
      meta: {
        total: result.rowCount
      }
    })
  } catch (err) {
    logger.error("Error from the Database while getting trip reviews", err)
    return res.status(500).send({ message: "Error from the Database while getting trip reviews" })
  }
}
