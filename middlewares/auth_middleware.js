import val from "validator"
import jwt from "jsonwebtoken";
import { logger } from "../utils/logger.js";


export function checkUserBody(validationOb, fields) {
  const { nickname, username, email, password } = validationOb

  fields.forEach(field => {
    if (field === "nickname") {
      if (typeof (nickname) !== "string" || nickname === "") {
        throw new Error("Nickname must be string and not empty string");
      }
    }
    else if (field === "username") {
      if (typeof (username) !== "string" || username === "") {
        throw new Error("Username must be string and not empty string");
      }
    }
    else if (field === "email") {
      if (typeof (email) !== "string" || email === "") {
        throw new Error("Email must be string and not empty string");
      }
      if (!val.isEmail(email)) {
        throw new Error("Email format Incorrect");
      }
    }
    else if (field === "password") {
      if (typeof (password) !== "string" || password === "") {
        throw new Error("Password must be string and not empty string");
      }

      let passwordRequirements = {
        minLength: 4,                  // الحد الأدنى للطول هو 8 محارف
        minLowercase: 0,               // محرف صغير واحد على الأقل (a-z)
        minUppercase: 0,               // محرف كبير واحد على الأقل (A-Z)
        minNumbers: 1,                 // رقم واحد على الأقل (0-9)
        minSymbols: 0,                 // رمز خاص واحد على الأقل (مثل @, #, $, إلخ)
        returnScore: false,            // إرجاع قيمة منطقية (Boolean) وليس نتيجة رقمية
        pointsPerUnique: 1,            // النقاط الممنوحة لكل محرف فريد
        pointsPerRepeat: 0.5,          // النقاط الممنوحة عند تكرار المحارف
        pointsForContainingLower: 10,  // نقاط إضافية لوجود محارف صغيرة
        pointsForContainingUpper: 10,  // نقاط إضافية لوجود محارف كبيرة
        pointsForContainingNumber: 10, // نقاط إضافية لوجود أرقام
        pointsForContainingSymbol: 10  // نقاط إضافية لوجود رموز
      }
      if (!val.isStrongPassword(password, passwordRequirements)) {
        throw new Error(`Enter stronger password`);
      }
    }
    else {
      throw new Error(`Unknown field: ${field}`);
    }
  })
  return validationOb
}

export function auth(headers) {
  const header = headers.authorization
  const token = header && header.split(" ")[1]

  try {
    const user = jwt.verify(token, process.env.secret)
    return user
  } catch (error) {
    logger.warn(`Unauthorized access attempt: ${error.message}`)
    throw new Error("unauthorized");
  }
}

export function optionalAuth(headers) {
  const header = headers.authorization
  const token = header && header.split(" ")[1]
  if (!token) {
    return null
  }
  try {
    return jwt.verify(token, process.env.secret)
  } catch {
    return null
  }
}

export function requireAuth(req, res, next) {
  try {
    req.user = auth(req.headers)
    next()
  } catch {
    return res.status(401).send({ status: "fail", message: "unauthorized" })
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).send({ status: "fail", message: "unauthorized" })
  }

  if (req.user.role !== "admin") {
    return res.status(403).send({ status: "fail", message: "Forbidden: Admins only" })
  }

  next()
}