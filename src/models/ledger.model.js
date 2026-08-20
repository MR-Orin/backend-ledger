const mongoose = require("mongoose")


const ledgerSchema = new mongoose.Schema({
    account: {
        type: mongoose.Schema.Types.ObjectId,
        ref:"user",
        required:[true, "Account is required"],
        index: true,
        immutable: true
    },
    amount:{
        type:Number,
        required: [true, "Amount is required to create a ledger"],
        immutable: true
    },
    transaction: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "transaction",
        required: [true, "A transaction is required to create a ledger"],
        index: true,
        immutable: true
    },
    type:{
        type: String,
        enum: {
            values: ["CREDIT", "DEBIT"],
            message: [
                "Type could either be Credit or Debit"
            ]
    },
    required: [true, "Ledger type is required"],
    immutable: true
    }
});

const preventLedgerChanges = () => {
    throw new Error("You cant change or edit a ledger")
}

ledgerSchema.pre('findOneAndUpdate', preventLedgerChanges);
ledgerSchema.pre('updateOne', preventLedgerChanges);
ledgerSchema.pre('deleteOne', preventLedgerChanges);
ledgerSchema.pre('remove', preventLedgerChanges);
ledgerSchema.pre('deleteMany', preventLedgerChanges);
ledgerSchema.pre('updateMany', preventLedgerChanges);
ledgerSchema.pre("findOneAndDelete", preventLedgerChanges);
ledgerSchema.pre("findOneAndReplace", preventLedgerChanges);

const ledgerModel = mongoose.model("ledger", ledgerSchema);

module.exports = ledgerModel;