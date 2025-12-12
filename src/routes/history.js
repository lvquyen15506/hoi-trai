const express = require('express')
const router = express.Router()
const Checkin = require('../models/Checkin')
const Spin = require('../models/Spin')

router.get('/', async (req, res) => {
    try {
        const checkins = await Checkin.find({ userId: req.user.userId })
            .sort({ createdAt: -1 })
            .limit(20)

        const spins = await Spin.find({ userId: req.user.userId })
            .populate('rewardId')
            .sort({ createdAt: -1 })
            .limit(20)

        res.render('history', {
            title: 'My History',
            user: req.user,
            checkins,
            spins
        })
    } catch (error) {
        res.status(500).render('error', { title: 'Error', error: error.message })
    }
})

module.exports = router
