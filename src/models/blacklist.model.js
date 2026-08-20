const mongoose = require('mongoose');

const blackListSchema = new mongoose.Schema({
    token: {
        type: String,
        required: [true, "A token is required"],
        unique: true,
    }
},{
    timestamps:true
});

blackListSchema.index({createdAt: 1}, {
    expireAfterSeconds: 60 * 60 * 24 * 3 // 3 days
});

const blackListModel = mongoose.model("blackList", blackListSchema);

module.exports = blackListModel;