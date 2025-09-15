import express from 'express';
import {
  createPurchaseOrder,
  createPurchaseOrderLines,
  getPurchaseOrderByNumber,
  getPurchaseOrderLines,
  getPurchaseOrders,
} from '../controllers/purchaseOrderController.js';
import { requestLogger } from '../middleware/requestLogger.js';
import { isAuthenticated } from '../middleware/authentication.js';


const router = express.Router();
 

router.post('/create', requestLogger, createPurchaseOrder);
router.get('/list', requestLogger, getPurchaseOrders);
router.post('/lines/create', requestLogger, createPurchaseOrderLines);
router.get('/details/:poNumber', requestLogger, getPurchaseOrderByNumber);
router.get('/lines/:poNumber', requestLogger, getPurchaseOrderLines);

export default router;