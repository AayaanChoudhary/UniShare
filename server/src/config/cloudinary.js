import "./env.js";
import { v2 as cloudinary } from "cloudinary";

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;

export const isCloudinaryConfigured = Boolean(
    cloudName &&
    apiKey &&
    apiSecret &&
    !cloudName.includes("your_cloud") &&
    !apiKey.includes("your_api") &&
    !apiSecret.includes("your_api")
);

if (isCloudinaryConfigured) {
    cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true,
    });
}

/**
 * Upload a local file buffer/path to Cloudinary when configured.
 * Supports private/authenticated storage for university ID documents (P5).
 */
export async function uploadToCloudinary(filePath, { folder = "unishare/items", isPrivate = false } = {}) {
    if (!isCloudinaryConfigured) return null;

    const options = {
        folder,
        resource_type: "image",
        type: isPrivate ? "authenticated" : "upload",
        access_mode: isPrivate ? "authenticated" : "public",
    };

    const result = await cloudinary.uploader.upload(filePath, options);
    return {
        url: result.secure_url,
        publicId: result.public_id,
        isPrivate,
    };
}

export function getPrivateCloudinaryUrl(publicId) {
    if (!isCloudinaryConfigured || !publicId) return null;
    return cloudinary.url(publicId, {
        type: "authenticated",
        sign_url: true,
        secure: true,
        expires_at: Math.floor(Date.now() / 1000) + 300,
    });
}

export { cloudinary };
