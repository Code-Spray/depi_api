import { con } from "../db.js"

export async function allTrips(req, res) {

  try {
    const selectq = `
              SELECT 
                t.*,
                COALESCE(
                  JSON_AGG(
                    JSON_BUILD_OBJECT(
                      'id', ti.id,
                      'day_number', ti.day_number,
                      'title', ti.title,
                      'description', ti.description
                    ) ORDER BY ti.day_number ASC
                  ) FILTER (WHERE ti.id IS NOT NULL),
                  '[]'::json
                ) AS itinerary
              FROM trips t
              LEFT JOIN trip_itinerary ti ON t.id = ti.trip_id
              GROUP BY t.id
              ORDER BY t.id ASC;
              `
    const selectResult = await con.query(selectq, values)

    res.status(200).send({
      "status": "success",
      "message": "Trips fetched successfully",
      "data": selectResult,
      "meta": {
        // "page": 1, "limit": 10,
        // "total": 48, "totalPages": 5
      }
    }
    )
  } catch (error) {
    console.log("Error from the Database while gitting the trips: ", error)
    res.status(500).send({ message: "Error from the Database while gitting the trips: " })
    return
  }
}