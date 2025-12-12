const { verifyToken, signToken } = require('../utils/jwt')
const User = require('../models/User')

module.exports = async (req, res, next) => {
    try {
        // Check for session token
        const token = req.cookies.session

        if (token) {
            const payload = verifyToken(token)
            if (payload) {
                // Load full user from database to get role and other fields
                const user = await User.findById(payload.userId)
                if (user) {
                    req.user = {
                        _id: user._id,
                        userId: user._id.toString(),
                        type: user.type,
                        email: user.email,
                        name: user.name,
                        role: user.role,
                        spinsAvailable: user.spinsAvailable
                    }

                    // Update lastSeenAt
                    await User.findByIdAndUpdate(payload.userId, {
                        lastSeenAt: new Date()
                    })
                }
            }
        }

        // Create guest user if no session
        if (!req.user) {
            const guestId = `guest_${Date.now()}_${Math.random().toString(36).substring(7)}`
            const guestUser = await User.create({
                type: 'guest',
                guestId,
                status: 'active',
                spinsAvailable: 0
            })

            const newToken = signToken({
                userId: guestUser._id.toString(),
                type: 'guest'
            })

            res.cookie('session', newToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
                maxAge: 7 * 24 * 60 * 60 * 1000
            })

            req.user = {
                userId: guestUser._id.toString(),
                type: 'guest'
            }
        }

        // Make user object available in views
        res.locals.user = req.user

        next()
    } catch (error) {
        next(error)
    }
}
