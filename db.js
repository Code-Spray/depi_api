import pg from "pg"
import "dotenv/config"


const { Pool } = pg

export const con = new Pool({
  connectionString: process.env.databaseUrl
})

export async function testDatabaseConection() {
  try {
    const result = await con.query("SELECT NOW()")
    console.log(result.rows)
    console.log("the conection is good")
  } catch (error) {
    console.log("there is an error in the conection : ", error)
  }
}