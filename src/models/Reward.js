const mongoose = require('mongoose')

const rewardSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    imageUrl: String,
    usageCount: {
        type: Number,
        default: 1
    },
    defaultWeight: {
        type: Number,
        default: 10,
        min: 0,
        max: 100
    },
    probability: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    },
    probabilityLocked: {
        type: Boolean,
        default: false
    },
    isReward: {
        type: Boolean,
        default: true
    },
    expireAfterHours: Number,
    createdAt: {
        type: Date,
        default: Date.now
    }
})

module.exports = mongoose.model('Reward', rewardSchema)
