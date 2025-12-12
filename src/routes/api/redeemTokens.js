const express = require('express')
const router = express.Router()
const Inventory = require('../../models/Inventory')
const RedeemToken = require('../../models/RedeemToken')
const { generateRedeemToken } = require('../../utils/jwt')
const { requireAuth } = require('../../middleware/guards')

// Create redeem token
router.post('/', requireAuth, async (req, res) => {
    try {
        const { inventoryId } = req.body

        if (!inventoryId) {
            return res.status(400).json({ success: false, error: 'Inventory ID is required' })
        }

        // Get inventory item
        const item = await Inventory.findOne({
            _id: inventoryId,
            userId: req.user.userId
        }).populate('rewardId')

        if (!item) {
            return res.status(404).json({ success: false, error: 'Item not found' })
        }

        if (item.status !== 'unused' || item.remainingUses <= 0) {
            return res.status(400).json({ success: false, error: 'Item not available for use' })
        }

        // Check if item is expired
        if (item.expireAt && new Date() > item.expireAt) {
            item.status = 'expired'
            await item.save()
            return res.status(400).json({ success: false, error: 'Item has expired' })
        }

        // Generate token
        const token = generateRedeemToken(item._id.toString(), req.user.userId)
        const expireAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

        // Create redeem token record
        const redeemToken = await RedeemToken.create({
            inventoryId: item._id,
            userId: req.user.userId,
            token,
            status: 'new',
            expireAt
        })

        res.json({
            success: true,
            token,
            expireAt,
            reward: item.rewardId
        })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

// Check token status
router.get('/:token/status', requireAuth, async (req, res) => {
    try {
        const { token } = req.params

        const redeemToken = await RedeemToken.findOne({ token })

        if (!redeemToken) {
            return res.json({ success: false, used: false })
        }

        res.json({
            success: true,
            used: redeemToken.status === 'used',
            status: redeemToken.status
        })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

module.exports = router
