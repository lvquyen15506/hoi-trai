const express = require('express')
const router = express.Router()
const bcrypt = require('bcryptjs')
const { signToken } = require('../utils/jwt')
const { requireAdminView } = require('../middleware/guards')
const User = require('../models/User')
const Wheel = require('../models/Wheel')
const Reward = require('../models/Reward')
const Checkin = require('../models/Checkin')
const Spin = require('../models/Spin')
const RedeemToken = require('../models/RedeemToken')

// Admin Dashboard
router.get('/dashboard', requireAdminView, async (req, res) => {
    try {
        const today = new Date()
        today.setHours(0, 0, 0, 0)

        // Stats
        const totalUsers = await User.countDocuments({ type: 'account' })
        const totalCheckins = await Checkin.countDocuments()
        const todayCheckins = await Checkin.countDocuments({
            createdAt: { $gte: today }
        })
        const totalSpins = await Spin.countDocuments()
        const todaySpins = await Spin.countDocuments({
            createdAt: { $gte: today }
        })
        const totalRedeemed = await RedeemToken.countDocuments({
            status: 'redeemed'
        })
        const todayRedeemed = await RedeemToken.countDocuments({
            status: 'redeemed',
            redeemedAt: { $gte: today }
        })

        res.render('admin/dashboard', {
            title: 'Admin Dashboard',
            layout: 'admin',
            user: req.user,
            stats: {
                totalUsers,
                totalCheckins,
                todayCheckins,
                totalSpins,
                todaySpins,
                totalRedeemed,
                todayRedeemed
            }
        })
    } catch (error) {
        res.status(500).render('error', { title: 'Error', error: error.message })
    }
})

// Redeem page
router.get('/redeem', requireAdminView, (req, res) => {
    res.render('admin/redeem', {
        title: 'Redeem Prizes',
        layout: 'admin'
    })
})

// Wheels management
router.get('/wheels', requireAdminView, async (req, res) => {
    try {
        const wheels = await Wheel.find().populate('segments.rewardId')
        const rewards = await Reward.find()

        res.render('admin/wheels', {
            title: 'Manage Wheels',
            layout: 'admin',
            wheels,
            rewards
        })
    } catch (error) {
        res.status(500).render('error', { title: 'Error', error: error.message })
    }
})

// Rewards management
router.get('/rewards', requireAdminView, async (req, res) => {
    try {
        const rewards = await Reward.find()

        res.render('admin/rewards', {
            title: 'Manage Rewards',
            layout: 'admin',
            rewards
        })
    } catch (error) {
        res.status(500).render('error', { title: 'Error', error: error.message })
    }
})

// Checkins gallery
router.get('/checkins', requireAdminView, async (req, res) => {
    try {
        const checkins = await Checkin.find({ consentMarketing: true })
            .populate('userId', 'name email')
            .sort({ createdAt: -1 })
            .limit(100)

        res.render('admin/checkins', {
            title: 'Check-in Gallery',
            layout: 'admin',
            checkins
        })
    } catch (error) {
        res.status(500).render('error', { title: 'Error', error: error.message })
    }
})

// Add spins page
router.get('/add-spins', requireAdminView, (req, res) => {
    res.render('admin/add-spins', {
        title: 'Cộng lượt quay',
        layout: 'admin',
        user: req.user
    })
})

// Users management page
router.get('/users', requireAdminView, (req, res) => {
    res.render('admin/users', {
        title: 'Quản lý người dùng',
        layout: 'admin',
        user: req.user
    })
})

module.exports = router
