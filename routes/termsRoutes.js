import express from 'express';
import { getDeliveryModes, getDeliveryTerms, getPaymentTerms } from '../controllers/termsController.js';

const router = express.Router();

router.get('/dlvModes', getDeliveryModes);
router.get('/dlvTerms', getDeliveryTerms);
router.get('/paymentTerms', getPaymentTerms);


export default router;