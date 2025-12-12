const mongoose = require('mongoose')

const spinSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    wheelId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Wheel',
        required: true
    },
    rewardId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Reward'
    },
    segmentId: {
        type: String,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    resultMeta: {
        rand: {
            type: Number,
            required: true
        },
        weightSnapshot: {
            type: Number,
            required: true
        }
    }
})

module.exports = mongoose.model('Spin', spinSchema)
