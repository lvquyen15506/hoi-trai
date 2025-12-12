const mongoose = require('mongoose')

const segmentSchema = new mongoose.Schema({
    segmentId: {
        type: String,
        required: true
    },
    rewardId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Reward'
    },
    label: {
        type: String,
        required: true
    },
    weight: {
        type: Number,
        required: true
    },
    stock: {
        type: Number,
        default: 0
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, { _id: false })

const wheelSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    segments: [segmentSchema],
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
})

module.exports = mongoose.model('Wheel', wheelSchema)
