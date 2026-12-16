import { con } from "../db.js"
import { logger } from "../utils/logger.js"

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

export async function getVisibleTrips(req, res) {
  const page = Math.max(parseInt(req.query.page) || 1, 1)
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100)
  const offset = (page - 1) * limit

  try {
    const selectq = `
      SELECT t.*, ${itinerarySql}
      FROM trips t
      WHERE t.is_visible = TRUE
      ORDER BY t.id ASC
      LIMIT $1 OFFSET $2;
    `
    const selectResult = await con.query(selectq, [limit, offset])

    const countResult = await con.query(
      `SELECT COUNT(*)::int AS total FROM trips WHERE is_visible = TRUE`
    )

    const trips = selectResult.rows
    const totalTrips = countResult.rows[0].total

    return res.status(200).send({
      status: "success",
      message: "Trips fetched successfully",
      data: trips,
      meta: {
        page,
        limit,
        total: totalTrips,
        totalPages: Math.ceil(totalTrips / limit)
      }
    })
  } catch (error) {
    logger.error("Error from the Database while getting the trips", error)
    return res.status(500).send({ status: "fail", message: "Error from the Database while getting the trips" })
  }
}

export async function tripById(req, res) {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).send({
      status: "fail",
      message: "Invalid trip ID"
    })
  }

  try {
    const selectq = `
      SELECT t.*, ${itinerarySql}
      FROM trips t
      WHERE t.id = $1 AND t.is_visible = TRUE;
    `
    const selectResult = await con.query(selectq, [id])

    if (selectResult.rowCount === 0) {
      return res.status(404).send({
        status: "fail",
        message: "Trip not found"
      })
    }

    return res.status(200).send({
      status: "success",
      message: "Trip fetched successfully",
      data: selectResult.rows[0]
    })
  } catch (error) {
    logger.error("Error from the Database while getting the trip", error)
    return res.status(500).send({ status: "fail", message: "Error from the Database while getting the trip" })
  }
}