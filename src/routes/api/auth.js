const express = require('express')
const router = express.Router()
const { signToken } = require('../../utils/jwt')
const User = require('../../models/User')

// Logout
router.post('/logout', (req, res) => {
    res.clearCookie('session')
    res.json({ success: true })
})

// Google OAuth callback (simplified - you'll need to implement OAuth flow)
router.post('/google', async (req, res) => {
    try {
        const { googleSubId, email, name, avatarUrl } = req.body

        // Check if user exists
        let user = await User.findOne({ googleSubId })

        if (!user) {
            // Check if current session is guest
            const currentUser = await User.findById(req.user.userId)

            if (currentUser && currentUser.type === 'guest') {
                // Merge guest account to new account
                user = await User.findByIdAndUpdate(
                    currentUser._id,
                    {
                        type: 'account',
                        provider: 'google',
                        googleSubId,
                        email,
                        name,
                        avatarUrl,
                        $unset: { guestId: '' }
                    },
                    { new: true }
                )
            } else {
                // Create new account
                user = await User.create({
                    type: 'account',
                    provider: 'google',
                    googleSubId,
                    email,
                    name,
                    avatarUrl,
                    status: 'active',
                    spinsAvailable: 0
                })
            }
        }

        const token = signToken({
            userId: user._id.toString(),
            type: 'account',
            email: user.email
        })

        res.cookie('session', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000
        })

        res.json({ success: true, user: { id: user._id, email: user.email, name: user.name } })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

module.exports = router
