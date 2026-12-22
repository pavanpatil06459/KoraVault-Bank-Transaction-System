const logger = require("../config/logger")

function notFoundHandler(req, res) {
    return res.status(404).json({
        message: "Route not found"
    })
}

function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        return next(err)
    }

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

    if (err.name === "ValidationError") {
        return res.status(400).json({
            message: "Validation failed",
            details: Object.values(err.errors).map((item) => item.message)
        })
    }

    if (err.code === 11000) {
        return res.status(409).json({
            message: "A record with this value already exists"
        })
    }

    logger.error({
        err,
        requestId: req.id,
        method: req.method,
        path: req.originalUrl
    }, "Unhandled request error")

    return res.status(err.status || 500).json({
        message: err.status ? err.message : "Internal server error"
    })
}

module.exports = {
    notFoundHandler,
    errorHandler
}
