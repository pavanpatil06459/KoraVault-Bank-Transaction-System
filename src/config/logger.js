const pino = require("pino")

const logger = pino({
    level: process.env.LOG_LEVEL || "info",
    redact: [
        "req.headers.authorization",
        "req.headers.cookie",
        "req.body.password",
        "req.body.token",
        "req.body.refreshToken"
    ]
})

module.exports = logger
