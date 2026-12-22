const express = require("express")
const cookieParser = require("cookie-parser")
const path = require("path")



// routes required
const authRouter = require("./routes/auth.routes")
const accountRouter = require("./routes/account.routes")
const transactionRouter = require("./routes/transaction.route")


const app = express()

app.use(express.json())
app.use(cookieParser())
app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")))


//Use Routes 
app.use("/api/auth", authRouter)
app.use("/api/accounts", accountRouter)
app.use("/api/transactions", transactionRouter)

app.use((err, req, res, next) => {
    if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
            message: "Profile photo must be smaller than 5 MB"
        })
    }

    if (err.message === "Only JPG, PNG, WEBP or GIF images are allowed") {
        return res.status(400).json({
            message: err.message
        })
    }

    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({
            message: "Invalid JSON body",
            expectedFormat: "Use quoted property names and string values"
        })
    }

    next(err)
})

module.exports = app