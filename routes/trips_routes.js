import { Router } from "express";
import { getVisibleTrips, tripById } from "../controlers/trips_controlers.js";

const tripsRouter = Router()

tripsRouter.get("/", getVisibleTrips)
tripsRouter.get("/:id", tripById)

export default tripsRouter