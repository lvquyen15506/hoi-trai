const mongoose = require('mongoose')

const redeemTokenSchema = new mongoose.Schema({
    inventoryId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Inventory',
        required: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    token: {
        type: String,
        required: true,
    },
    status: {
        type: String,
        enum: ['new', 'redeemed', 'expired'],
        default: 'new'
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    expireAt: {
        type: Date,
        required: true
    },
    redeemedAt: Date,
    redeemedByAdminId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
})

redeemTokenSchema.index({ token: 1 }, { unique: true })

module.exports = mongoose.model('RedeemToken', redeemTokenSchema)
