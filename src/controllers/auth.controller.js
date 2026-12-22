const userModel = require("../models/user.model")
const jwt = require("jsonwebtoken")
const emailService = require("../services/email.service")

function publicUser(user) {
    return {
        _id: user._id,
        email: user.email,
        name: user.name,
        dateOfBirth: user.dateOfBirth || null,
        profilePhoto: user.profilePhoto || ""
    }
}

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
    user: publicUser(user),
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
    user: publicUser(user),
    token
})
}

async function getProfileController(req, res) {
    return res.status(200).json({
        user: publicUser(req.user)
    })
}

async function updateProfileController(req, res) {
    const { name, dateOfBirth } = req.body

    if (
        name !== undefined &&
        (typeof name !== "string" || name.trim().length === 0)
    ) {
        return res.status(400).json({
            message: "Name must be a non-empty string"
        })
    }

    if (dateOfBirth !== undefined && dateOfBirth !== null && dateOfBirth !== "") {
        const parsedDate = new Date(dateOfBirth)

        if (Number.isNaN(parsedDate.getTime()) || parsedDate > new Date()) {
            return res.status(400).json({
                message: "Date of birth must be a valid past date"
            })
        }

        req.user.dateOfBirth = parsedDate
    } else if (dateOfBirth !== undefined) {
        req.user.dateOfBirth = null
    }

    if (name !== undefined) {
        req.user.name = name.trim()
    }

    await req.user.save()

    return res.status(200).json({
        message: "Profile updated successfully",
        user: publicUser(req.user)
    })
}

async function uploadProfilePhotoController(req, res) {
    if (!req.file) {
        return res.status(400).json({
            message: "Profile photo is required"
        })
    }

    req.user.profilePhoto =
        `${req.protocol}://${req.get("host")}/uploads/profile/${req.file.filename}`

    await req.user.save()

    return res.status(200).json({
        message: "Profile photo updated successfully",
        user: publicUser(req.user)
    })
}

module.exports = {
    userRegisterController, 
    userLoginController,
    getProfileController,
    updateProfileController,
    uploadProfilePhotoController
}