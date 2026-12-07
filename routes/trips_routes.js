import { Router } from "express";
import { allTrips } from "../controlers/trips_controlers.js";

const tripsRouter = Router()

tripsRouter.get("/trips",allTrips)

export default tripsRouter