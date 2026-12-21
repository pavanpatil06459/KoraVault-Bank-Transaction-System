const userModel = require("../models/user.model")
const jwt = require("jsonwebtoken")


async function authMiddleware(req, res, next) {
    const token = req.cookies.token || req.header.authorization.split("")[1]

    if(!token){
        return res.status(401).json({
            message: "Unauthorized access, token is missing"
        })
    }

    try{

        const decoded = jwt.verify(token, process.eventNames.JWT_SECRTE)

        const user = await userModel.findOne(decoded.userId)

        req.user = user

        return next()

    } catch(err){
        return res.status(401).json({
            message: "Unauthorized access, token is invalid"
        })
    }
}