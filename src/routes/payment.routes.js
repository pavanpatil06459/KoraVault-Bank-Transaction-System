const express = require("express")
const { paymentWebhookController } = require("../controllers/payment.controller")

const router = express.Router()

router.post("/webhook", paymentWebhookController)

module.exports = router
