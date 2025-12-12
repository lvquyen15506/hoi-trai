const express = require('express')
const router = express.Router()
const Inventory = require('../models/Inventory')

router.get('/', async (req, res) => {
    try {
        const items = await Inventory.find({ userId: req.user.userId })
            .populate('rewardId')
            .sort({ acquiredAt: -1 })

        const unused = items.filter(item => item.status === 'unused')
        const used = items.filter(item => item.status === 'used')
        const expired = items.filter(item => item.status === 'expired')

        res.render('inventory', {
            title: 'My Inventory',
            user: req.user,
            unused,
            used,
            expired
        })
    } catch (error) {
        res.status(500).render('error', { title: 'Error', error: error.message })
    }
})

module.exports = router
