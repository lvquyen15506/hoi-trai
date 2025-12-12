const express = require('express')
const router = express.Router()
const User = require('../models/User')
const Wheel = require('../models/Wheel')

router.get('/', async (req, res) => {
    try {
        const user = await User.findById(req.user.userId)
        const wheel = await Wheel.findOne().populate('segments.rewardId')

        res.render('spin', {
            title: 'Spin the Wheel',
            user: req.user,
            spinsAvailable: user.spinsAvailable,
            wheel: wheel ? wheel.toObject() : null
        })
    } catch (error) {
        res.status(500).render('error', { title: 'Error', error: error.message })
    }
})

module.exports = router
