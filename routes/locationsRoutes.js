import express from "express";
import { getSites, getCurrencies, getWarehouses } from "../controllers/locationsController.js";

const router = express.Router();

router.get('/sites', getSites);
router.get('/warehouses', getWarehouses);
router.get('/currencies', getCurrencies);

export default router;