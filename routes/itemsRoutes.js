import express from "express";
import { getItems } from "../controllers/itemsController.js";

const router = express.Router();

router.get("/allItems", getItems);

export default router;