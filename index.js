
import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import cors from 'cors';
import purchaseOrderRoutes from './routes/purchaseOrderRoutes.js';
import vendorRoutes from './routes/vendorRoutes.js';
import authenticationRoutes from './routes/authenticationRoutes.js';
import fieldsRoutes from './routes/fieldsRoutes.js';
import { requestLogger } from './middleware/requestLogger.js';
import { connectDB } from './db/config.js';
import termsRoutes from './routes/termsRoutes.js';
import locationsRoutes from './routes/locationsRoutes.js';
import itemsRoutes from './routes/itemsRoutes.js';
const app = express();
connectDB();

app.use(cors());
app.use(express.json());
app.use(requestLogger);

app.use('/api/po', purchaseOrderRoutes);
app.use('/api/auth', authenticationRoutes);
app.use('/api', itemsRoutes);
app.use('/api', vendorRoutes);
app.use('/api/terms', termsRoutes);
app.use('/api/locations', locationsRoutes);

app.get('/', (req, res) => {
    res.send('Dynamics External Exposed API');
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => console.log(`Server running on port ${PORT}`));

//app.use('/api/fields', fieldsRoutes); //deprecated