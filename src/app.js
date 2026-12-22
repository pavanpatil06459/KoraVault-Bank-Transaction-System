const express = require("express")
const cookieParser = require("cookie-parser")
const path = require("path")
const crypto = require("crypto")
const cors = require("cors")
const helmet = require("helmet")
const { rateLimit } = require("express-rate-limit")
const pinoHttp = require("pino-http")
const logger = require("./config/logger")
const { notFoundHandler, errorHandler } = require("./middleware/error.middleware")
const { csrfProtection, csrfTokenController } = require("./middleware/csrf.middleware")



// routes required
const authRouter = require("./routes/auth.routes")
const accountRouter = require("./routes/account.routes")
const transactionRouter = require("./routes/transaction.route")
const paymentRouter = require("./routes/payment.routes")


const app = express()

app.disable("x-powered-by")
app.set("trust proxy", 1)
app.use(helmet({
    crossOriginResourcePolicy: {
        policy: "cross-origin"
    }
}))
app.use(cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true
}))
app.use(pinoHttp({
    logger,
    genReqId: () => crypto.randomUUID()
}))
app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: "draft-8",
    legacyHeaders: false
}))
app.use(express.json({
    verify: (req, res, buffer) => {
        req.rawBody = buffer
    }
}))
app.use(cookieParser())
app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")))
app.use(csrfProtection)

app.get("/health", (req, res) => {
    return res.status(200).json({
        status: "ok"
    })
})

app.get("/ready", (req, res) => {
    const mongoose = require("mongoose")
    const ready = mongoose.connection.readyState === 1

    return res.status(ready ? 200 : 503).json({
        status: ready ? "ready" : "not-ready",
        database: ready ? "connected" : "disconnected"
    })
})

app.get("/api/auth/csrf-token", csrfTokenController)

//Use Routes 
app.use("/api/auth", authRouter)
app.use("/api/accounts", accountRouter)
app.use("/api/transactions", transactionRouter)
app.use("/api/payments", paymentRouter)

app.use(notFoundHandler)
app.use(errorHandler)

module.exports = app