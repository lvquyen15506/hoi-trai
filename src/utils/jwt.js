const jwt = require('jsonwebtoken')

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key'

exports.signToken = (payload, expiresIn = '7d') => {
    return jwt.sign(payload, JWT_SECRET, { expiresIn })
}

exports.verifyToken = (token) => {
    try {
        return jwt.verify(token, JWT_SECRET)
    } catch (error) {
        return null
    }
}

exports.generateRedeemToken = (inventoryId, userId) => {
    const payload = {
        inventoryId,
        userId,
        type: 'redeem'
    }
    return jwt.sign(payload, JWT_SECRET, { expiresIn: '10m' })
}

exports.verifyRedeemToken = (token) => {
    try {
        const decoded = jwt.verify(token, JWT_SECRET)
        if (decoded.type === 'redeem') {
            return {
                inventoryId: decoded.inventoryId,
                userId: decoded.userId
            }
        }
        return null
    } catch (error) {
        return null
    }
}
