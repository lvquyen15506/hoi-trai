const express = require('express')
const router = express.Router()
const { requireCTVView } = require('../middleware/guards')
const User = require('../models/User')
const Checkin = require('../models/Checkin')
const RedeemToken = require('../models/RedeemToken')
const Inventory = require('../models/Inventory')

// CTV Dashboard
router.get('/dashboard', requireCTVView, async (req, res) => {
    try {
        const today = new Date()
        today.setHours(0, 0, 0, 0)

        // Stats
        const totalCheckins = await Checkin.countDocuments()
        const todayCheckins = await Checkin.countDocuments({
            createdAt: { $gte: today }
        })
        const totalRedeemed = await RedeemToken.countDocuments({
            status: 'redeemed'
        })
        const todayRedeemed = await RedeemToken.countDocuments({
            status: 'redeemed',
            redeemedAt: { $gte: today }
        })

        res.render('ctv/dashboard', {
            title: 'CTV Dashboard',
            layout: 'ctv',
            user: req.user,
            stats: {
                totalCheckins,
                todayCheckins,
                totalRedeemed,
                todayRedeemed
            }
        })
    } catch (error) {
        res.status(500).render('error', { title: 'Error', error: error.message })
    }
})

// CTV Redeem page (scan QR)
router.get('/redeem', requireCTVView, (req, res) => {
    res.render('ctv/redeem', {
        title: 'Scan QR Code',
        layout: 'ctv',
        user: req.user
    })
})

// CTV Checkins gallery (with consent only)
router.get('/checkins', requireCTVView, async (req, res) => {
    try {
        const checkins = await Checkin.find({ consentMarketing: true })
            .populate('userId', 'name email')
            .sort({ createdAt: -1 })
            .limit(100)

        res.render('ctv/checkins', {
            title: 'Check-in Gallery',
            layout: 'ctv',
            user: req.user,
            checkins
        })
    } catch (error) {
        res.status(500).render('error', { title: 'Error', error: error.message })
    }
})

module.exports = router
