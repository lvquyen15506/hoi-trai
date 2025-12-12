const mongoose = require('mongoose')

const inventorySchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    rewardId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Reward',
        required: true
    },
    spinId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Spin',
        required: true
    },
    status: {
        type: String,
        enum: ['unused', 'used', 'expired'],
        default: 'unused'
    },
    remainingUses: {
        type: Number,
        default: 1
    },
    acquiredAt: {
        type: Date,
        default: Date.now
    },
    expireAt: Date
})

inventorySchema.index({ userId: 1, status: 1 })

module.exports = mongoose.model('Inventory', inventorySchema)
