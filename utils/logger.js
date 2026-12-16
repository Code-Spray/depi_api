import fs from "fs"
import path from "path"

const LOGS_DIR = path.resolve("logs")
const SEPARATOR = "=".repeat(80)

// Ensure logs directory exists
if (!fs.existsSync(LOGS_DIR)) {
  fs.mkdirSync(LOGS_DIR, { recursive: true })
}

function getTimestamps() {
  const now = new Date()
  const pad = (n) => String(n).padStart(2, "0")

  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  const hour = pad(now.getHours())
  const time = `${hour}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`

  return {
    full: `${date} ${time}`,
    fileName: `${date}_${hour}.log`, // Hourly log rotation (best practice)
  }
}

function writeToFile(line) {
  const { fileName } = getTimestamps()
  const filePath = path.join(LOGS_DIR, fileName)

  fs.appendFile(filePath, line + "\n", (err) => {
    if (err) {
      console.error("Failed to write to log file:", err.message)
    }
  })
}

function formatError(err) {
  if (!err) return ""
  if (err instanceof Error) return ` | ${err.stack || err.message}`
  return ` | ${String(err)}`
}

export const logger = {
  separator() {
    console.log("\n" + SEPARATOR)
    writeToFile("\n" + SEPARATOR)
  },

  info(message) {
    const { full } = getTimestamps()
    const line = `[${full}] [INFO] ${message}`
    console.log(line)
    writeToFile(line)
  },

  warn(message) {
    const { full } = getTimestamps()
    const line = `[${full}] [WARN] ${message}`
    console.warn(line)
    writeToFile(line)
  },

  error(message, err) {
    const { full } = getTimestamps()
    const line = `[${full}] [ERROR] ${message}${formatError(err)}`
    console.error(line)
    writeToFile(line)
  },
}
