import jwt from 'jsonwebtoken';
import User from '../model/User.js';
import dotenv from 'dotenv';
import { getAccessToken } from '../middleware/token.js';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET;

const JWT_EXPIRES_IN = '1h';

export const signup = async (req, res) => {
    const { email, password } = req.body;
    try {
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists' });
        }
        const user = new User({ email, password });
        await user.save();
        res.status(201).json({ message: 'User created successfully' });
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
}

export const login = async (req, res) => {
    const { email, password } = req.body;
    
    try {
        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        const user = await User.findOne({ email: email.toLowerCase().trim() });
        console.log('User found:', user);

        if (!user) {
            return res.status(401).json({ message: 'Invalid email or password (no user)' });
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid email or password (wrong password)' });
        }

        const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
        console.log("user :", { userId: user._id });
        console.log('JWT Token:', token);

        const dynamicsToken = await getAccessToken();
        //console.log('Dynamics Token:', dynamicsToken);

        user.authToken = token;
        user.lastActiveAt = new Date();
        user.DynamicsToken = dynamicsToken.access_token;
        user.DynamicsTokenExpiredAt = new Date(Date.now() + (dynamicsToken.expires_in * 1000));
        await user.save();
        res.status(200).json({ token });
    } catch (error) {
        console.error('Login error:', error);
        console.log('JWT_SECRET:', JWT_SECRET);
        res.status(500).json({ message: 'Server error during login', error: error.message });
    }

};

    export const logout = async (req, res) => {
        const token = req.headers.authorization?.split(' ')[1];
        try {
            const user = await User.findOne({ authToken: token });
            if (user) {
                user.authToken = null;
                await user.save();
            }
            res.status(200).json({ message: 'Logged out' });
        } catch (err) {
            res.status(500).json({ message: 'Logout failed' });
        }
    };