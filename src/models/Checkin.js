const mongoose = require('mongoose')

const checkinSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    photoUrl: {
        type: String,
        required: true
    },
    photoKey: {
        type: String,
        required: true
    },
    consentMarketing: {
        type: Boolean,
        default: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    meta: {
        ip: String,
        ua: String
    }
})

checkinSchema.index({ userId: 1, createdAt: -1 })

module.exports = mongoose.model('Checkin', checkinSchema)
