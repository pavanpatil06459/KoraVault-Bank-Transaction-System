const crypto = require("crypto")
const jwt = require("jsonwebtoken")
const refreshTokenModel = require("../models/refresh-token.model")

function hashToken(token) {
    return crypto.createHash("sha256").update(token).digest("hex")
}

function createAccessToken(user) {
    return jwt.sign(
        { userId: user.id },
        process.env.JWT_SECRET,
        { expiresIn: "15m" }
    )
}

async function createRefreshToken(user) {
    const token = crypto.randomBytes(48).toString("hex")
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

    await refreshTokenModel.create({
        user: user._id,
        tokenHash: hashToken(token),
        expiresAt
    })

    return token
}

async function rotateRefreshToken(token) {
    const tokenHash = hashToken(token)
    const record = await refreshTokenModel.findOne({
        tokenHash,
        revokedAt: null,
        expiresAt: { $gt: new Date() }
    })

    if (!record) {
        const error = new Error("Refresh token is invalid or expired")
        error.status = 401
        throw error
    }

    record.revokedAt = new Date()
    await record.save()

    return record.user
}

async function revokeRefreshToken(token) {
    await refreshTokenModel.updateOne(
        { tokenHash: hashToken(token) },
        { revokedAt: new Date() }
    )
}

module.exports = {
    hashToken,
    createAccessToken,
    createRefreshToken,
    rotateRefreshToken,
    revokeRefreshToken
}
