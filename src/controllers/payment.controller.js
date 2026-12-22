const crypto = require("crypto")
const mongoose = require("mongoose")
const accountModel = require("../models/account.model")
const transactionModel = require("../models/transaction.model")
const ledgerModel = require("../models/ledger.model")

function verifySignature(rawBody, signature) {
    if (!process.env.PAYMENT_WEBHOOK_SECRET || !signature) {
        return false
    }

    const expected = crypto
        .createHmac("sha256", process.env.PAYMENT_WEBHOOK_SECRET)
        .update(rawBody)
        .digest("hex")

    const provided = Buffer.from(signature.replace(/^sha256=/, ""), "utf8")
    const actual = Buffer.from(expected, "utf8")

    return provided.length === actual.length &&
        crypto.timingSafeEqual(provided, actual)
}

async function paymentWebhookController(req, res) {
    const signature =
        req.headers["x-koravault-signature"] ||
        req.headers["x-webhook-signature"]

    if (!verifySignature(req.rawBody, signature)) {
        return res.status(401).json({
            message: "Invalid payment webhook signature"
        })
    }

    const {
        accountId,
        ammount,
        idempotencyKey,
        providerPaymentId,
        status
    } = req.body

    if (status !== "succeeded") {
        return res.status(200).json({
            message: "Payment event ignored"
        })
    }

    const amount = Number(ammount)

    if (
        !accountId ||
        !idempotencyKey ||
        !providerPaymentId ||
        !Number.isFinite(amount) ||
        amount <= 0
    ) {
        return res.status(400).json({
            message: "Invalid payment webhook payload"
        })
    }

    const existing = await transactionModel.findOne({ idempotencyKey })

    if (existing) {
        return res.status(200).json({
            message: "Payment already processed",
            transaction: existing
        })
    }

    const account = await accountModel.findById(accountId)

    if (!account || account.status !== "ACTIVE") {
        return res.status(400).json({
            message: "Account is not eligible for payment"
        })
    }

    const session = await mongoose.startSession()

    try {
        session.startTransaction()

        const [transaction] = await transactionModel.create([{
            toAccount: account._id,
            ammount: amount,
            idempotencyKey,
            providerPaymentId,
            type: "DEPOSIT"
        }], { session })

        await ledgerModel.create([{
            account: account._id,
            ammount: amount,
            transaction: transaction._id,
            type: "CREDIT"
        }], {
            session,
            ordered: true
        })

        transaction.status = "COMPLETED"
        await transaction.save({ session })
        await session.commitTransaction()

        return res.status(201).json({
            message: "Verified payment deposited successfully",
            transaction
        })
    } catch (error) {
        await session.abortTransaction()

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Payment idempotency key already exists"
            })
        }

        throw error
    } finally {
        await session.endSession()
    }
}

module.exports = {
    paymentWebhookController
}
