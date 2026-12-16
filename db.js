import pg from "pg"
import "dotenv/config"
import { logger } from "./utils/logger.js"


const { Pool } = pg

export const con = new Pool({
  connectionString: process.env.databaseUrl
})

export async function testDatabaseConection() {
  try {
    await con.query("SELECT NOW()")
    logger.info("Database connection is good")
  } catch (error) {
    logger.error("Database connection failed", error)
  }
}