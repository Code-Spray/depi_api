import { Router } from "express";
import { createBooking, getBookingById, getUserBookings } from "../controlers/booking_controler.js";
import { requireAuth } from "../middlewares/auth_middleware.js";
import { validateBookingBody } from "../middlewares/booking_middleware.js";

const bookingRouter = Router()

bookingRouter.get("/", requireAuth, getUserBookings)
bookingRouter.post("/", requireAuth, validateBookingBody, createBooking)
bookingRouter.get("/:id", requireAuth, getBookingById)

export default bookingRouter
