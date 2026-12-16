import { con } from "../db.js";
import { logger } from "../utils/logger.js";

export async function getUserData(req,res) {
  const id = Number(req.params.id)

  if (!Number.isInteger(id)) {
    return res.status(400).send({ message: "Invalid user id" })
  }

  if (req.user.id !== id && req.user.role !== "admin") {
    return res.status(403).send({ message: "Forbidden" })
  }

  try {
    const result = await con.query(
      "SELECT id, username, email, nickname, role, created_at FROM users_data WHERE id = $1",
      [id]
    )
    if (result.rowCount === 0) {
      return res.status(404).send({ message: "User not found" })
    }
    res.status(200).send(result.rows[0])
  } catch (error) {
    logger.error("Error from the Database while getting the user", error)
    res.status(500).send({ message: "Error from the Database while getting the user" })
  }
}




