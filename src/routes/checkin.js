const express = require('express')
const router = express.Router()
const User = require('../models/User')
const Checkin = require('../models/Checkin')

router.get('/', async (req, res) => {
    try {
        const user = await User.findById(req.user.userId)

        // Calculate next checkin time
        let nextCheckinAt = null
        let canCheckin = true

        if (user.lastCheckinAt) {
            const timeSinceLastCheckin = Date.now() - user.lastCheckinAt.getTime()
            const minInterval = 60 * 60 * 1000 // 60 minutes

            if (timeSinceLastCheckin < minInterval) {
                canCheckin = false
                nextCheckinAt = new Date(user.lastCheckinAt.getTime() + minInterval)
            }
        }

        res.render('checkin', {
            title: 'Check-in',
            user: req.user,
            canCheckin,
            nextCheckinAt,
            spinsAvailable: user.spinsAvailable
        })
    } catch (error) {
        res.status(500).render('error', { title: 'Error', error: error.message })
    }
})

module.exports = router
