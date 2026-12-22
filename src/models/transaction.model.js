const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema({
  fromAccount: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "account",
    required: function () {
      return ["TRANSFER", "WITHDRAWAL", "REVERSAL"].includes(this.type);
    },
    index: true,
  },
  toAccount: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "account",
    required: function () {
      return ["TRANSFER", "DEPOSIT", "REVERSAL"].includes(this.type);
    },
    index: true,
  },

  type: {
    type: String,
    enum: {
      values: ["TRANSFER", "DEPOSIT", "WITHDRAWAL", "REVERSAL"],
      message: "Invalid transaction type",
    },
    default: "TRANSFER",
  },

  status: {
    type: String,
    enum: {
      values: ["PENDING", "COMPLETED", "FAILED", "REVERSED"],
      message: "Status can be either PENDING, COMPLETED, FAILED or REVERSED",
    },
    default: "PENDING",
  },

  ammount: {
        type: Number,
        required: [true, "Ammount is requited for creating a transaction"],
        min: [0, "Transaction ammount cannot be negative"]
  },
  idempotencyKey: {
    type: String,
    required: [true, "Idempotency Key is required for creating a trasanction"],
    index: true,
    unique: true
  },
  providerPaymentId: {
    type: String,
    default: null,
    index: true
  },
  reversedTransaction: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "transaction",
    default: null,
    index: true
  }
}, {
  timestamps: true
});

const transactionModel = mongoose.model("transaction", transactionSchema)

module.exports = transactionModel
