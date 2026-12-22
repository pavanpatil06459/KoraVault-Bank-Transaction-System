const fs = require("fs")
const path = require("path")
const crypto = require("crypto")
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3")

const localDirectory = path.join(__dirname, "..", "..", "uploads", "profile")

function createS3Client() {
    return new S3Client({
        region: process.env.AWS_REGION,
        credentials: process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
            ? {
                accessKeyId: process.env.AWS_ACCESS_KEY_ID,
                secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
            }
            : undefined
    })
}

async function uploadProfileImage(file, userId) {
    const extension = path.extname(file.originalname).toLowerCase()
    const key = `profile/${userId}-${crypto.randomUUID()}${extension}`

    if (process.env.AWS_S3_BUCKET) {
        const client = createS3Client()
        await client.send(new PutObjectCommand({
            Bucket: process.env.AWS_S3_BUCKET,
            Key: key,
            Body: file.buffer,
            ContentType: file.mimetype,
            ACL: "public-read"
        }))

        const publicBaseUrl = process.env.AWS_S3_PUBLIC_URL ||
            `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com`

        return `${publicBaseUrl.replace(/\/$/, "")}/${key}`
    }

    fs.mkdirSync(localDirectory, { recursive: true })
    const fileName = key.replace("profile/", "")
    const filePath = path.join(localDirectory, fileName)
    fs.writeFileSync(filePath, file.buffer)

    return `${process.env.API_URL || "http://localhost:3000"}/uploads/profile/${fileName}`
}

module.exports = {
    uploadProfileImage
}
