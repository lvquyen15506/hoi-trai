const express = require('express')
const router = express.Router()
const Inventory = require('../../models/Inventory')
const { requireAuth } = require('../../middleware/guards')

// Get my inventory
router.get('/me', requireAuth, async (req, res) => {
    try {
        const items = await Inventory.find({ userId: req.user.userId })
            .populate('rewardId')
            .sort({ acquiredAt: -1 })

        res.json({
            success: true,
            items
        })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

module.exports = router
