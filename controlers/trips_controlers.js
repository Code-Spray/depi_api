import { con } from "../db.js"

export async function allTrips(req, res) {
  const page = Math.max(parseInt(req.query.page) || 1, 1)
  const limit = Math.min(parseInt(req.query.limit) || 1, 100)
  const toIgnore = (page - 1) * limit

  try {
    const selectq = `
              SELECT
                  t.*,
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
                FROM trips t
                ORDER BY t.id ASC
                LIMIT $1 OFFSET $2;
              `
    let values = [limit, toIgnore]
    const selectResult = await con.query(selectq, values)
    const countResult = await con.query(`SELECT COUNT(*)::int AS total FROM trips`)
    let trips = selectResult.rows
    let totalTrips = countResult.rows[0].total
    res.status(200).send({
      "status": "success",
      "message": "Trips fetched successfully",
      "data": trips,
      "meta": {
        "page": page, "limit": limit,
        "total": totalTrips, "totalPages": Math.ceil(totalTrips / limit)
      }
    })
    return
  } catch (error) {
    console.log("Error from the Database while gitting the trips: ", error)
    res.status(500).send({ message: "Error from the Database while gitting the trips: " })
    return
  }
}