const express = require('express')
const router = express.Router()
const Checkin = require('../../models/Checkin')
const RedeemToken = require('../../models/RedeemToken')
const Inventory = require('../../models/Inventory')
const { requireAdmin, requireCTV } = require('../../middleware/guards')

// Delete multiple checkins (admin only)
router.post('/checkins/delete', requireAdmin, async (req, res) => {
    try {
        const { checkinIds } = req.body

        if (!checkinIds || !Array.isArray(checkinIds) || checkinIds.length === 0) {
            return res.status(400).json({ message: 'Invalid checkin IDs' })
        }

        const result = await Checkin.deleteMany({
            _id: { $in: checkinIds }
        })

        res.json({
            success: true,
            deletedCount: result.deletedCount,
            message: `Deleted ${result.deletedCount} check-ins`
        })
    } catch (error) {
        console.error('Error deleting checkins:', error)
        res.status(500).json({ message: 'Failed to delete check-ins' })
    }
})

// Redeem token (CTV can redeem)
router.post('/redeem', requireCTV, async (req, res) => {
    try {
        const { token } = req.body

        // Find token
        const redeemToken = await RedeemToken.findOne({ token }).populate('inventoryId')

        if (!redeemToken) {
            return res.status(404).json({ success: false, error: 'Token not found' })
        }

        if (redeemToken.status === 'redeemed') {
            return res.status(400).json({ success: false, error: 'Token already redeemed' })
        }

        if (redeemToken.status === 'expired') {
            return res.status(400).json({ success: false, error: 'Token expired' })
        }

        // Mark as redeemed
        redeemToken.status = 'redeemed'
        redeemToken.redeemedAt = new Date()
        redeemToken.redeemedBy = req.user.userId
        await redeemToken.save()

        // Mark inventory as used
        if (redeemToken.inventoryId) {
            redeemToken.inventoryId.isUsed = true
            redeemToken.inventoryId.usedAt = new Date()
            await redeemToken.inventoryId.save()
        }

        res.json({
            success: true,
            reward: redeemToken.inventoryId?.rewardId,
            message: 'Token redeemed successfully'
        })
    } catch (error) {
        console.error('Error redeeming token:', error)
        res.status(500).json({ success: false, error: error.message })
    }
})

module.exports = router
