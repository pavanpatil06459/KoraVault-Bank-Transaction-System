
const userModel = require("../models/user.model")
const crypto = require("crypto")
const emailService = require("../services/email.service")
const authTokenService = require("../services/auth-token.service")
const profileStorageService = require("../services/profile-storage.service")
const smsService = require("../services/sms.service")

function normalizeMobileNumber(value) {
    const digits = String(value || "").replace(/\D/g, "")

    if (!digits) {
        return ""
    }

    if (digits.length === 10) {
        return `+91${digits}`
    }

    return `+${digits}`
}

function publicUser(user) {
    return {
        _id: user._id,
        email: user.email,
        name: user.name,
        mobileNumber: user.mobileNumber,
        dateOfBirth: user.dateOfBirth || null,
        profilePhoto: user.profilePhoto || "",
        emailVerified: Boolean(user.emailVerified)
    }
}

// Cookie configuration
function setRefreshCookie(res, refreshToken) {
    const isProduction = process.env.NODE_ENV === "production"

    res.cookie("refresh-token", refreshToken, {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
        path: "/",
        maxAge: 7 * 24 * 60 * 60 * 1000
    })
}

function setAccessCookie(res, accessToken) {
    const isProduction = process.env.NODE_ENV === "production"

    res.cookie("token", accessToken, {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
        path: "/",
        maxAge: 15 * 60 * 1000
    })
}

// User Register Controller
// POST /api/auth/register

async function userRegisterController(req, res) {
    const { email, password, name, mobileNumber } = req.body

    if (!mobileNumber) {
        return res.status(400).json({
            message: "Mobile number is required"
        })
    }

    const isExists = await userModel.findOne({
        $or: [
            { email },
            { mobileNumber: normalizeMobileNumber(mobileNumber) }
        ]
    })

    if (isExists) {
        return res.status(422).json({
            message: "User already exists with this email or mobile number",
            status: "Failed"
        })
    }

    const user = await userModel.create({
        email,
        password,
        name,
        mobileNumber: normalizeMobileNumber(mobileNumber)
    })

    // Send registration response immediately.
    res.status(201).json({
        message: "Registration successful. Please verify your email before logging in.",
        user: publicUser(user)
    })

    // Send verification email without delaying the response.
    emailService.sendRegistrationEmail(user.email, user.name)
        .catch((error) => {
            console.error("Registration email failed:", error)
        })
}


// User Login Controller
// POST /api/auth/login
async function userLoginController(req, res) {
    const { email, password } = req.body

    const user = await userModel.findOne({ email }).select("+password")

    if (!user) {
        return res.status(401).json({
            message: "Email or password is INVALID"
        })
    }

    const isValidPassword = await user.comparePassword(password)

    if (!isValidPassword) {
        return res.status(401).json({
            message: "Email or password is INVALID"
        })
    }

    const token = authTokenService.createAccessToken(user)
    const refreshToken = await authTokenService.createRefreshToken(user)

    setAccessCookie(res, token)
    setRefreshCookie(res, refreshToken)

    return res.status(200).json({
        user: publicUser(user),
        token
    })
}

// Refresh Token Controller
// POST /api/auth/refresh
async function refreshController(req, res) {
    const refreshToken =
        req.cookies?.["refresh-token"] || req.body?.refreshToken

    if (!refreshToken) {
        return res.status(401).json({
            message: "Refresh token is missing"
        })
    }

    const userId = await authTokenService.rotateRefreshToken(refreshToken)
    const user = await userModel.findById(userId)

    if (!user) {
        return res.status(401).json({
            message: "Refresh token is invalid"
        })
    }

    const accessToken = authTokenService.createAccessToken(user)
    const nextRefreshToken = await authTokenService.createRefreshToken(user)

    setAccessCookie(res, accessToken)
    setRefreshCookie(res, nextRefreshToken)

    return res.status(200).json({
        token: accessToken,
        user: publicUser(user)
    })
}

// Logout Controller
// POST /api/auth/logout
async function logoutController(req, res) {
    const refreshToken =
        req.cookies?.["refresh-token"] || req.body?.refreshToken

    if (refreshToken) {
        await authTokenService.revokeRefreshToken(refreshToken)
    }

    const isProduction = process.env.NODE_ENV === "production"

    const cookieOptions = {
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
        path: "/"
    }

    res.clearCookie("token", cookieOptions)
    res.clearCookie("refresh-token", cookieOptions)

    return res.status(200).json({
        message: "Logged out successfully"
    })
}

// Verify Email Controller
async function verifyEmailController(req, res) {
    const tokenHash = authTokenService.hashToken(req.params.token)

    const user = await userModel.findOne({
        emailVerificationTokenHash: tokenHash,
        emailVerificationExpires: { $gt: new Date() }
    }).select("+emailVerificationTokenHash +emailVerificationExpires")

    if (!user) {
        return res.status(400).json({
            message: "Verification link is invalid or expired"
        })
    }

    user.emailVerified = true
    user.emailVerificationTokenHash = null
    user.emailVerificationExpires = null

    await user.save()

    return res.status(200).json({
        message: "Email verified successfully"
    })
}

// Resend Verification Controller
async function resendVerificationController(req, res) {
    const user = await userModel.findOne({
        email: req.body.email
    })

    if (user && !user.emailVerified) {
        const verificationToken = crypto.randomBytes(32).toString("hex")

        user.emailVerificationTokenHash =
            authTokenService.hashToken(verificationToken)

        user.emailVerificationExpires =
            new Date(Date.now() + 24 * 60 * 60 * 1000)

        await user.save()

        await emailService.sendEmailVerification(
            user.email,
            user.name,
            `${process.env.FRONTEND_URL || "http://localhost:5173"}/verify-email/${verificationToken}`
        )
    }

    return res.status(200).json({
        message: "If the account exists and is unverified, a verification email has been sent"
    })
}

// Forgot Password Controller
async function forgotPasswordController(req, res) {
    const user = await userModel.findOne({
        email: req.body.email
    })

    if (user) {
        const resetToken = crypto.randomBytes(32).toString("hex")

        user.passwordResetTokenHash =
            authTokenService.hashToken(resetToken)

        user.passwordResetExpires =
            new Date(Date.now() + 30 * 60 * 1000)

        await user.save()

        await emailService.sendPasswordReset(
            user.email,
            user.name,
            `${process.env.FRONTEND_URL || "http://localhost:5173"}/reset-password/${resetToken}`
        )
    }

    return res.status(200).json({
        message: "If the email exists, a password reset link has been sent"
    })
}

// Request Mobile OTP Controller
async function requestMobileOtpController(req, res) {
    const { email } = req.body

    if (!email) {
        return res.status(400).json({
            message: "Email is required"
        })
    }

    const user = await userModel.findOne({ email })

    if (user) {
        const normalizedMobile = normalizeMobileNumber(user.mobileNumber)

        if (!normalizedMobile) {
            return res.status(400).json({
                message: "No mobile number is registered for this account"
            })
        }

        if (user.mobileNumber !== normalizedMobile) {
            user.mobileNumber = normalizedMobile
        }

        const otp = String(crypto.randomInt(100000, 1000000))

        user.passwordResetOtpHash =
            authTokenService.hashToken(otp)

        user.passwordResetOtpExpires =
            new Date(Date.now() + 10 * 60 * 1000)

        await user.save()

        try {
            await smsService.sendOtp(normalizedMobile, otp)
        } catch (error) {
            console.error("SMS OTP delivery failed:", error)

            return res.status(503).json({
                message: "SMS delivery is temporarily unavailable"
            })
        }
    }

    return res.status(200).json({
        message: "If the mobile number exists, an OTP has been sent"
    })
}

// Verify Mobile OTP Controller
async function verifyMobileOtpController(req, res) {
    const { email, otp } = req.body

    if (!email || !otp) {
        return res.status(400).json({
            message: "Email and OTP are required"
        })
    }

    const normalizedOtp = String(otp).trim()

    if (!/^\d{6}$/.test(normalizedOtp)) {
        return res.status(400).json({
            message: "OTP must contain exactly 6 digits"
        })
    }

    const otpHash = authTokenService.hashToken(normalizedOtp)

    const user = await userModel.findOne({
        email,
        passwordResetOtpHash: otpHash,
        passwordResetOtpExpires: { $gt: new Date() }
    }).select("+passwordResetOtpHash +passwordResetOtpExpires")

    if (!user) {
        return res.status(400).json({
            message: "OTP is invalid or expired"
        })
    }

    const resetToken = crypto.randomBytes(32).toString("hex")

    user.passwordResetTokenHash =
        authTokenService.hashToken(resetToken)

    user.passwordResetExpires =
        new Date(Date.now() + 30 * 60 * 1000)

    user.passwordResetOtpHash = null
    user.passwordResetOtpExpires = null

    await user.save()

    return res.status(200).json({
        message: "OTP verified successfully",
        resetToken
    })
}

// Reset Password Controller
async function resetPasswordController(req, res) {
    const tokenHash = authTokenService.hashToken(req.params.token)

    const user = await userModel.findOne({
        passwordResetTokenHash: tokenHash,
        passwordResetExpires: { $gt: new Date() }
    }).select("+passwordResetTokenHash +passwordResetExpires")

    if (!user) {
        return res.status(400).json({
            message: "Reset link is invalid or expired"
        })
    }

    if (
        typeof req.body.password !== "string" ||
        req.body.password.length < 8
    ) {
        return res.status(400).json({
            message: "Password must contain at least 8 characters"
        })
    }

    user.password = req.body.password
    user.passwordResetTokenHash = null
    user.passwordResetExpires = null

    await user.save()

    return res.status(200).json({
        message: "Password reset successfully"
    })
}

// Get Profile Controller
async function getProfileController(req, res) {
    return res.status(200).json({
        user: publicUser(req.user)
    })
}

// Update Profile Controller
async function updateProfileController(req, res) {
    const { name, dateOfBirth, mobileNumber } = req.body

    if (
        name !== undefined &&
        (typeof name !== "string" || name.trim().length === 0)
    ) {
        return res.status(400).json({
            message: "Name must be a non-empty string"
        })
    }

    if (
        dateOfBirth !== undefined &&
        dateOfBirth !== null &&
        dateOfBirth !== ""
    ) {
        const parsedDate = new Date(dateOfBirth)

        if (
            Number.isNaN(parsedDate.getTime()) ||
            parsedDate > new Date()
        ) {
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

    if (mobileNumber !== undefined) {
        const normalizedMobile = normalizeMobileNumber(mobileNumber)

        if (!normalizedMobile) {
            return res.status(400).json({
                message: "Mobile number is invalid"
            })
        }

        const existingMobile = await userModel.findOne({
            mobileNumber: normalizedMobile,
            _id: { $ne: req.user._id }
        })

        if (existingMobile) {
            return res.status(409).json({
                message: "Mobile number is already registered"
            })
        }

        req.user.mobileNumber = normalizedMobile
    }

    await req.user.save()

    return res.status(200).json({
        message: "Profile updated successfully",
        user: publicUser(req.user)
    })
}

// Upload Profile Photo Controller
async function uploadProfilePhotoController(req, res) {
    if (!req.file) {
        return res.status(400).json({
            message: "Profile photo is required"
        })
    }

    req.user.profilePhoto =
        await profileStorageService.uploadProfileImage(
            req.file,
            req.user._id
        )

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
    uploadProfilePhotoController,
    refreshController,
    logoutController,
    verifyEmailController,
    forgotPasswordController,
    requestMobileOtpController,
    verifyMobileOtpController,
    resetPasswordController,
    resendVerificationController
}
