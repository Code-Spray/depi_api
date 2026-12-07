import { Router } from "express";
import { addTrip, getAllTrips, getTripById } from "../controlers/admin/admin_trips_controler.js";
import { requireAuth, requireAdmin } from "../middlewares/auth_middleware.js";

const adminRouter = Router()

adminRouter.get("/trips", requireAuth, requireAdmin, getAllTrips)
adminRouter.post("/trips", requireAuth, requireAdmin, addTrip)
adminRouter.put("/trips/:id", requireAuth, requireAdmin,getTripById)

export default adminRouter

