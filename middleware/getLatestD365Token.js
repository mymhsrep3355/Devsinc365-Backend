import User from "../model/User.js";
import { getAccessToken } from "./token.js";

export const getLatestD365Token = async (userId) => {
    const user = await User.findById(userId);
    
    if (!user) throw new Error('User not found');

    const now = new Date();

    if (user.DynamicsToken && user.DynamicsTokenExpiredAt && user.DynamicsTokenExpiredAt > now) {
        return user.DynamicsToken;
    }
    const newTokenData = await getAccessToken();
    user.DynamicsToken = newTokenData.access_token;
    user.DynamicsTokenExpiredAt = new Date(Date.now() + (newTokenData.expires_in * 1000));
    await user.save();
    
    return newTokenData;
}