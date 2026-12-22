const test = require("node:test")
const assert = require("node:assert/strict")
const supertest = require("supertest")
const mongoose = require("mongoose")
const crypto = require("crypto")
const jwt = require("jsonwebtoken")
const { MongoMemoryReplSet } = require("mongodb-memory-server")

process.env.EMAIL_DISABLED = "true"
process.env.JWT_SECRET = "test-secret"
process.env.NODE_ENV = "test"
process.env.PAYMENT_WEBHOOK_SECRET = "test-webhook-secret"

const app = require("../src/app")
const accountModel = require("../src/models/account.model")
const transactionModel = require("../src/models/transaction.model")
const ledgerModel = require("../src/models/ledger.model")
const userModel = require("../src/models/user.model")
const authTokenService = require("../src/services/auth-token.service")

let mongo
let request

test.before(async () => {
    mongo = await MongoMemoryReplSet.create({
        replSet: {
            count: 1,
            storageEngine: "wiredTiger"
        }
    })

    await mongoose.connect(mongo.getUri())
    request = supertest(app)
})

test.after(async () => {
    await mongoose.disconnect()
    await mongo.stop()
})

test.beforeEach(async () => {
    await Promise.all([
        accountModel.deleteMany({}),
        transactionModel.deleteMany({}),
        userModel.deleteMany({}),
        ledgerModel.collection.deleteMany({})
    ])
})

test("register and login a user", async () => {
    const registration = await request
        .post("/api/auth/register")
        .send({
            email: "test@example.com",
            password: "Password123!",
            name: "Test User",
            mobileNumber: "+919876543210"
        })

    assert.equal(registration.status, 201)
    assert.equal(registration.body.token, undefined)
    assert.equal(registration.body.user.emailVerified, false)
    assert.equal(registration.body.user.email, "test@example.com")

    const login = await request
        .post("/api/auth/login")
        .send({
            email: "test@example.com",
            password: "Password123!"
        })

    assert.equal(login.status, 200)
    assert.ok(login.body.token)
})

test("deposit and transfer money atomically", async () => {
    const registration = await request
        .post("/api/auth/register")
        .send({
            email: "bank@example.com",
            password: "Password123!",
            name: "Bank User",
            mobileNumber: "+919876543211"
        })

    const login = await request
        .post("/api/auth/login")
        .send({
            email: "bank@example.com",
            password: "Password123!"
        })

    const token = login.body.token
    assert.doesNotThrow(() => jwt.verify(token, process.env.JWT_SECRET))
    const sourceResponse = await request
        .post("/api/accounts/")
        .set("Authorization", `Bearer ${token}`)

    const destinationResponse = await request
        .post("/api/accounts/")
        .set("Authorization", `Bearer ${token}`)

    assert.equal(sourceResponse.status, 201)
    assert.equal(destinationResponse.status, 201)

    const sourceId = sourceResponse.body.account._id
    const destinationId = destinationResponse.body.account._id

    const deposit = await request
        .post(`/api/accounts/${sourceId}/deposit`)
        .set("Authorization", `Bearer ${token}`)
        .send({
            ammount: 100,
            idempotencyKey: "deposit-test"
        })

    assert.equal(deposit.status, 201)

    const transfer = await request
        .post("/api/transactions/")
        .set("Authorization", `Bearer ${token}`)
        .send({
            fromAccount: sourceId,
            toAccount: destinationId,
            ammount: 25,
            idempotencyKey: "transfer-test"
        })

    assert.equal(transfer.status, 201)
    assert.equal(transfer.body.transaction.status, "COMPLETED")

    const accountDetails = await request
        .get(`/api/accounts/${sourceId}`)
        .set("Authorization", `Bearer ${token}`)

    assert.equal(accountDetails.status, 200)
    assert.equal(accountDetails.body.account.balance, 75)

    const deactivate = await request
        .post(`/api/accounts/${sourceId}/deactivate`)
        .set("Authorization", `Bearer ${token}`)

    assert.equal(deactivate.status, 200)

    const reactivate = await request
        .post(`/api/accounts/${sourceId}/reactivate`)
        .set("Authorization", `Bearer ${token}`)

    assert.equal(reactivate.status, 200)
    assert.equal(reactivate.body.account.status, "ACTIVE")

    const reverse = await request
        .post(`/api/transactions/${transfer.body.transaction._id}/reverse`)
        .set("Authorization", `Bearer ${token}`)

    assert.equal(reverse.status, 201)
    assert.equal(reverse.body.transaction.type, "REVERSAL")

    const withdraw = await request
        .post(`/api/accounts/${sourceId}/withdraw`)
        .set("Authorization", `Bearer ${token}`)
        .send({
            ammount: 20,
            idempotencyKey: "withdraw-test"
        })

    assert.equal(withdraw.status, 201)
    assert.equal(withdraw.body.transaction.type, "WITHDRAWAL")

    const sourceBalance = await request
        .get(`/api/accounts/${sourceId}/balance`)
        .set("Authorization", `Bearer ${token}`)

    const destinationBalance = await request
        .get(`/api/accounts/${destinationId}/balance`)
        .set("Authorization", `Bearer ${token}`)

    assert.equal(sourceBalance.body.balance, 80)
    assert.equal(destinationBalance.body.balance, 0)
})

test("accepts a signed verified payment webhook", async () => {
    const registration = await request
        .post("/api/auth/register")
        .send({
            email: "payment@example.com",
            password: "Password123!",
            name: "Payment User",
            mobileNumber: "+919876543212"
        })

    const account = await accountModel.create({
        user: registration.body.user._id,
        status: "ACTIVE",
        currency: "INR"
    })

    const payload = {
        accountId: account._id.toString(),
        ammount: 50,
        idempotencyKey: "payment-webhook-test",
        providerPaymentId: "provider-payment-1",
        status: "succeeded"
    }
    const rawBody = JSON.stringify(payload)
    const signature = crypto
        .createHmac("sha256", process.env.PAYMENT_WEBHOOK_SECRET)
        .update(rawBody)
        .digest("hex")

    const response = await request
        .post("/api/payments/webhook")
        .set("x-koravault-signature", signature)
        .send(payload)

    assert.equal(response.status, 201)
    assert.equal(response.body.transaction.type, "DEPOSIT")
    assert.equal(response.body.transaction.providerPaymentId, "provider-payment-1")
})

test("requests and verifies a mobile password-reset OTP", async () => {
    const registration = await request
        .post("/api/auth/register")
        .send({
            email: "otp@example.com",
            password: "Password123!",
            name: "OTP User",
            mobileNumber: "+919876543213"
        })

    assert.equal(registration.status, 201)

    const requestOtp = await request
        .post("/api/auth/forgot-password/mobile")
        .send({
            email: "otp@example.com"
        })

    assert.equal(requestOtp.status, 200)

    const user = await userModel.findOne({
        email: "otp@example.com"
    }).select("+passwordResetOtpHash +passwordResetOtpExpires")

    assert.ok(user.passwordResetOtpHash)
    assert.ok(user.passwordResetOtpExpires > new Date())

    const otp = "123456"
    user.passwordResetOtpHash = authTokenService.hashToken(otp)
    await user.save()

    const verify = await request
        .post("/api/auth/forgot-password/mobile/verify")
        .send({
            email: "otp@example.com",
            otp
        })

    assert.equal(verify.status, 200)
    assert.ok(verify.body.resetToken)
})
