const mongoose = require('mongoose')

const userSchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ['guest', 'account'],
        required: true
    },
    guestId: {
        type: String,
    },
    username: {
        type: String,
        sparse: true
    },
    provider: {
        type: String,
        enum: ['google', 'local']
    },
    googleSubId: {
        type: String,
    },
    email: {
        type: String,
    },
    name: String,
    avatarUrl: String,
    passwordHash: String,
    role: {
        type: String,
        enum: ['user', 'ctv', 'admin'],
        default: 'user'
    },
    spinsAvailable: {
        type: Number,
        default: 0
    },
    lastCheckinAt: Date,
    createdAt: {
        type: Date,
        default: Date.now
    },
    lastSeenAt: {
        type: Date,
        default: Date.now
    },
    status: {
        type: String,
        enum: ['active', 'blocked'],
        default: 'active'
    }
})

userSchema.index({ guestId: 1 }, { sparse: true, unique: true })
userSchema.index({ guestId: 1 }, { sparse: true, unique: true })
userSchema.index({ username: 1 }, { sparse: true, unique: true })
userSchema.index({ email: 1 }, { sparse: true, unique: true })

module.exports = mongoose.model('User', userSchema)
