import { con } from "../../db.js"
import { logger } from "../../utils/logger.js"

const MAX_LIMIT = 100

const isPositiveInt = (value) => Number.isInteger(value) && value > 0

export async function getAllReviews(req, res) {
  const page = Math.max(parseInt(req.query.page) || 1, 1)
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), MAX_LIMIT)
  const offset = (page - 1) * limit

  const values = []
  let where = ""
  if (req.query.isVisible === "true" || req.query.isVisible === "false") {
    values.push(req.query.isVisible === "true")
    where = `WHERE r.is_visible = $${values.length}`
  }

  try {
    const listResult = await con.query(
      `SELECT r.id, r.trip_id, t.title AS trip_title, r.reviewer_name,
              r.rating, r.comment, r.is_visible, r.created_at
       FROM reviews r
       LEFT JOIN trips t ON t.id = r.trip_id
       ${where}
       ORDER BY r.created_at DESC
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, limit, offset]
    )

    const countResult = await con.query(
      `SELECT COUNT(*)::int AS total FROM reviews r ${where}`,
      values
    )

    const total = countResult.rows[0].total
    return res.status(200).send({
      status: "success",
      message: "Reviews fetched successfully",
      data: listResult.rows,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (err) {
    logger.error("Error from the Database while getting admin reviews", err)
    return res.status(500).send({ status: "fail", message: "Error from the Database while getting reviews" })
  }
}

export async function updateReviewVisibility(req, res) {
  const id = Number(req.params.id)
  if (!isPositiveInt(id)) {
    return res.status(400).send({ status: "fail", message: "Invalid review ID" })
  }

  const isVisible = req.body?.isVisible
  if (typeof isVisible !== "boolean") {
    return res.status(400).send({ status: "fail", message: "isVisible must be a boolean" })
  }

  try {
    const updateResult = await con.query(
      `UPDATE reviews
       SET is_visible = $1
       WHERE id = $2
       RETURNING id, trip_id, reviewer_name, rating, comment, is_visible, created_at`,
      [isVisible, id]
    )

    if (updateResult.rowCount === 0) {
      return res.status(404).send({ status: "fail", message: "Review not found" })
    }

    return res.status(200).send({
      status: "success",
      message: "Review visibility updated successfully",
      data: updateResult.rows[0],
      meta: null
    })
  } catch (err) {
    logger.error("Error from the Database while updating review visibility", err)
    return res.status(500).send({ status: "fail", message: "Error from the Database while updating review visibility" })
  }
}

export async function deleteReview(req, res) {
  const id = Number(req.params.id)
  if (!isPositiveInt(id)) {
    return res.status(400).send({ status: "fail", message: "Invalid review ID" })
  }

  try {
    const deleteResult = await con.query(
      "DELETE FROM reviews WHERE id = $1 RETURNING id",
      [id]
    )

    if (deleteResult.rowCount === 0) {
      return res.status(404).send({ status: "fail", message: "Review not found" })
    }

    return res.status(200).send({
      status: "success",
      message: "Review deleted successfully",
      data: { id },
      meta: null
    })
  } catch (err) {
    logger.error("Error from the Database while deleting review", err)
    return res.status(500).send({ status: "fail", message: "Error from the Database while deleting review" })
  }
}