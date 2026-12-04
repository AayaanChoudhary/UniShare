import fs from "fs";
import path from "path";
import crypto from "crypto";
import multer from "multer";
import { fileURLToPath } from "url";
import { isCloudinaryConfigured, uploadToCloudinary } from "../config/cloudinary.js";
import { AppError } from "./errorHandler.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_ROOT = path.resolve(__dirname, "../../uploads");
export const ITEMS_UPLOAD_DIR = path.join(UPLOADS_ROOT, "items");
export const IDS_UPLOAD_DIR = path.join(UPLOADS_ROOT, "ids");
export const EVIDENCE_UPLOAD_DIR = path.join(UPLOADS_ROOT, "evidence");

for (const dir of [ITEMS_UPLOAD_DIR, IDS_UPLOAD_DIR, EVIDENCE_UPLOAD_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
}

const ALLOWED_MIME = new Set([
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif",
]);

function makeDiskStorage(targetDir) {
    return multer.diskStorage({
        destination: (_req, _file, cb) => cb(null, targetDir),
        filename: (_req, file, cb) => {
            const ext = path.extname(file.originalname || "").toLowerCase() || ".jpg";
            const safeExt = [".jpg", ".jpeg", ".png", ".webp", ".gif"].includes(ext) ? ext : ".jpg";
            const unique = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${safeExt}`;
            cb(null, unique);
        },
    });
}

function imageFilter(_req, file, cb) {
    if (!ALLOWED_MIME.has(file.mimetype)) {
        return cb(new AppError("Only JPG, PNG, WebP, or GIF images are allowed.", 400));
    }
    cb(null, true);
}

export const uploadItemPhotos = multer({
    storage: makeDiskStorage(ITEMS_UPLOAD_DIR),
    fileFilter: imageFilter,
    limits: { fileSize: 5 * 1024 * 1024, files: 5 },
});

export const uploadIdDocument = multer({
    storage: makeDiskStorage(IDS_UPLOAD_DIR),
    fileFilter: imageFilter,
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});

export const uploadEvidencePhotos = multer({
    storage: makeDiskStorage(EVIDENCE_UPLOAD_DIR),
    fileFilter: imageFilter,
    limits: { fileSize: 5 * 1024 * 1024, files: 4 },
});

export const uploadSingleMemoryOrDisk = multer({
    storage: multer.memoryStorage(),
    fileFilter: imageFilter,
    limits: { fileSize: 5 * 1024 * 1024, files: 2 },
});

/**
 * Resolves uploaded multer files to final URLs.
 * Stores locally under /uploads/... by default, and upgrades automatically
 * to Cloudinary (public or authenticated private) when Cloudinary env keys are configured.
 */
export async function finalizeUploadedFiles(files = [], { folder = "items", isPrivate = false } = {}) {
    const urls = [];
    for (const file of files) {
        if (!file) continue;
        if (isCloudinaryConfigured) {
            try {
                const uploaded = await uploadToCloudinary(file.path, {
                    folder: `unishare/${folder}`,
                    isPrivate,
                });
                if (uploaded?.url) {
                    urls.push(
                        isPrivate
                            ? `/api/auth/id-document/${encodeURIComponent(`cloudinary-private:${uploaded.publicId}`)}`
                            : uploaded.url
                    );
                    fs.unlink(file.path, () => {});
                    continue;
                }
            } catch (err) {
                console.warn("[Upload] Cloudinary failed, keeping local file:", err.message);
            }
        }
        urls.push(isPrivate ? `/api/auth/id-document/${encodeURIComponent(file.filename)}` : `/uploads/${folder}/${file.filename}`);
    }
    return urls;
}

/**
 * Read a local upload path (or public asset path) as base64 for Gemini Vision inspection.
 */
export function readImageAsBase64(imageUrlOrPath) {
    if (!imageUrlOrPath || typeof imageUrlOrPath !== "string") return null;

    if (imageUrlOrPath.startsWith("data:image/")) {
        const match = imageUrlOrPath.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
        if (!match) return null;
        return { mimeType: match[1], data: match[2] };
    }

    let candidatePath = null;
    if (imageUrlOrPath.startsWith("/uploads/")) {
        const rel = imageUrlOrPath.replace(/^\/uploads\//, "");
        candidatePath = path.resolve(UPLOADS_ROOT, rel);
    } else if (imageUrlOrPath.startsWith("/")) {
        candidatePath = path.resolve(__dirname, "../../../client/public", imageUrlOrPath.slice(1));
    } else if (fs.existsSync(imageUrlOrPath)) {
        candidatePath = imageUrlOrPath;
    }

    if (!candidatePath || !fs.existsSync(candidatePath)) return null;
    const ext = path.extname(candidatePath).toLowerCase();
    const mimeType =
        ext === ".png"
            ? "image/png"
            : ext === ".webp"
            ? "image/webp"
            : ext === ".gif"
            ? "image/gif"
            : "image/jpeg";
    return {
        mimeType,
        data: fs.readFileSync(candidatePath).toString("base64"),
    };
}
