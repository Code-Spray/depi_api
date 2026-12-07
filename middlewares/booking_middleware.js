import val from "validator"

export function validateBookingBody(req, res, next) {
  const {
    tripId,
    fullName,
    email,
    phone,
    travelersCount,
    travelDate,
    notes
  } = req.body || {}

  const parsedTripId = Number(tripId)
  if (!Number.isInteger(parsedTripId) || parsedTripId <= 0) {
    return res.status(400).send({ status: "fail", message: "tripId must be a positive integer" })
  }

  if (typeof fullName !== "string" || fullName.trim() === "" || fullName.trim().length > 150) {
    return res.status(400).send({ status: "fail", message: "fullName is required and must be at most 150 characters" })
  }

  if (typeof email !== "string" || !val.isEmail(email.trim()) || email.trim().length > 255) {
    return res.status(400).send({ status: "fail", message: "A valid email is required" })
  }

  if (typeof phone !== "string" || phone.trim() === "" || phone.trim().length > 30) {
    return res.status(400).send({ status: "fail", message: "phone is required and must be at most 30 characters" })
  }

  const parsedTravelers = travelersCount === undefined ? 1 : Number(travelersCount)
  if (!Number.isInteger(parsedTravelers) || parsedTravelers <= 0) {
    return res.status(400).send({ status: "fail", message: "travelersCount must be a positive integer" })
  }

  let parsedDate = null
  if (travelDate !== undefined && travelDate !== null && travelDate !== "") {
    if (typeof travelDate !== "string" || !val.isDate(travelDate, { format: "YYYY-MM-DD", strictMode: true })) {
      return res.status(400).send({ status: "fail", message: "travelDate must be a valid date in YYYY-MM-DD format" })
    }
    parsedDate = travelDate
  }

  if (notes !== undefined && notes !== null && typeof notes !== "string") {
    return res.status(400).send({ status: "fail", message: "notes must be a string" })
  }

  req.bookingData = {
    tripId: parsedTripId,
    fullName: fullName.trim(),
    email: email.trim(),
    phone: phone.trim(),
    travelers: parsedTravelers,
    preferredDate: parsedDate,
    notes: notes ? notes.trim() : null
  }

  next()
}
