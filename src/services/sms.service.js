async function sendOtp(mobileNumber, otp) {
    if (process.env.SMS_PROVIDER === "twilio") {
        const twilio = require("twilio")
        const client = twilio(
            process.env.TWILIO_ACCOUNT_SID,
            process.env.TWILIO_AUTH_TOKEN
        )

        await client.messages.create({
            to: mobileNumber,
            from: process.env.TWILIO_PHONE_NUMBER,
            body: `Your KoraVault password reset OTP is ${otp}. It expires in 10 minutes.`
        })
        return
    }

    if (
        process.env.SMS_PROVIDER === "local" ||
        process.env.NODE_ENV !== "production"
    ) {
        console.log(`Development OTP for ${mobileNumber}: ${otp}`)
        return
    }

    throw new Error("SMS provider is not configured")
}

module.exports = {
    sendOtp
}
