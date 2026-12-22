const fs = require("fs")
const path = require("path")
const crypto = require("crypto")
const multer = require("multer")

const uploadDirectory = path.join(
    __dirname,
    "..",
    "..",
    "uploads",
    "profile"
)
const allowedMimeTypes = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif"
])

fs.mkdirSync(uploadDirectory, { recursive: true })

const storage = multer.diskStorage({
    destination: uploadDirectory,
    filename: (req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase()
        callback(null, `${req.user._id}-${crypto.randomUUID()}${extension}`)
    }
})

const profilePhotoUpload = multer({
    storage,
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: (req, file, callback) => {
        if (!allowedMimeTypes.has(file.mimetype)) {
            return callback(new Error("Only JPG, PNG, WEBP or GIF images are allowed"))
        }

        callback(null, true)
    }
})

module.exports = profilePhotoUpload
