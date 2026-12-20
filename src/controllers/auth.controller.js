const userModel = require("../models/user.model")
const jwt = require("jsonwebtoken")
const emailService = require("../services/email.service")


// user register controller and 
// POST / api/auth/register
async function userRegisterController(req, res){

const {email,password,name} = req.body

const isExists = await userModel.findOne({
    email:email
})

if(isExists){
    return res.status(422).json({
        message:"User already exists with email",
        status: "Failed"
    })
}

const user = await userModel.create({
    email, password, name
})

const token = jwt.sign({userId:user.id},process.env.JWT_SECRET,{
    expiresIn:"3d"
})

await emailService.sendRegistrationEmail(user.email, user.name)

res.cookie("token",token)
res.status(201).json({
    user:{
        _id:user._id,
        email:user.email,
        name:user.name
    },
    token
})

}

// - User Login Controller
//  - POST /api/auth/login

async function userLoginController(req,res){
    const { email, password } = req.body

    const user = await userModel.findOne({ email }).select("+password")

    if(!user) {
        return res.status(401).json({
            message: "Email or password is INVALID"
        })
    }

    const isValidPassword = await user.comparePassword(password)
     if(!isValidPassword) {
        return res.status(401).json({
            message: "Email or password is INVALID"
        })
    }

    const token = jwt.sign({userId:user.id},process.env.JWT_SECRET,{
    expiresIn:"3d"
})

res.cookie("token",token)
res.status(200).json({
    user:{
        _id:user._id,
        email:user.email,
        name:user.name
    },
    token
})
}

module.exports = {
    userRegisterController, 
    userLoginController
}