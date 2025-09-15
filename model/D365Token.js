import mongoose from 'mongoose';

const D365TokenSchema = new mongoose.Schema({
    access_token: { type: String, required: true },
    token_type: { type: String },
    resource: { type: String },
    expires_on: { type: Number, required: true },
}, { timestamps: true });

export default mongoose.model('D365Token', D365TokenSchema);