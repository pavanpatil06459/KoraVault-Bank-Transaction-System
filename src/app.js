const express = require("express")
const cookieParser = require("cookie-parser")



// routes required
const authRouter = require("./routes/auth.routes")
const accountRouter = require("./routes/account.routes")


const app = express()

app.use(express.json())
app.use(cookieParser())


//Use Routes 
app.use("/api/auth", authRouter)
app.use("/api/accounts", accountRouter)

app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({
            message: "Invalid JSON body",
            expectedFormat: "Use quoted property names and string values"
        })
    }

    next(err)
})

module.exports = app