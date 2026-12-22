const mongoose = require('mongoose');
const ledgerSchema = new mongoose.Schema({
    account: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "account",
        required: [ true, "Ledger must be associated with an account" ],
        index: true,
        immutable: true
    },

    ammount: {
        type: Number,
        required: [true, "Ammount is required for creating a ledger entry"],
        immutable: true
    },
    transaction: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "transaction",
        required: [true, "Ledger must be associated with a trasaction"],
        index: true,
        immutable: true
    },
    type: {
        type: String,
        enum: {
            values: ["CREDIT","DEBIT"],
            message: "Type can be either CREDIT or DEBIT",

        },
        required: [true, "Ledger type is required"],
        immutable: true
    }

})


function preventLedgerModifucation(){
    throw new Error("Legder entries are immutable and cannot be modified or deleted");
}

ledgerSchema.pre('findOneUpdate', preventLedgerModifucation);
ledgerSchema.pre('updateOne', preventLedgerModifucation);
ledgerSchema.pre('deleteOne', preventLedgerModifucation);
ledgerSchema.pre('remove', preventLedgerModifucation);
ledgerSchema.pre('deleteMany', preventLedgerModifucation);
ledgerSchema.pre('findOneAndDelete', preventLedgerModifucation);
ledgerSchema.pre('findOneAndReplace', preventLedgerModifucation);


const ledgerModel = mongoose.model('ledger', ledgerSchema);

module.exports = ledgerModel;
