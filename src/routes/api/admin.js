const express = require('express')
const router = express.Router()
const User = require('../../models/User')
const RedeemToken = require('../../models/RedeemToken')
const Inventory = require('../../models/Inventory')
const Wheel = require('../../models/Wheel')
const Reward = require('../../models/Reward')
const Checkin = require('../../models/Checkin')
const { verifyRedeemToken } = require('../../utils/jwt')
const { requireAdmin } = require('../../middleware/guards')
const { syncRewardsToWheel, addRewardToWheel, removeRewardFromWheel, updateRewardWeight } = require('../../utils/wheelSync')

// Redeem token
router.post('/redeem', requireAdmin, async (req, res) => {
    try {
        const { token } = req.body

        if (!token) {
            return res.status(400).json({ success: false, error: 'Token is required' })
        }

        // Verify JWT token
        const decoded = verifyRedeemToken(token)
        if (!decoded) {
            return res.status(400).json({ success: false, error: 'Invalid or expired token' })
        }

        // Get redeem token record
        const redeemToken = await RedeemToken.findOne({ token })
            .populate({
                path: 'inventoryId',
                populate: { path: 'rewardId' }
            })

        if (!redeemToken) {
            return res.status(404).json({ success: false, error: 'Token not found' })
        }

        // Check status
        if (redeemToken.status === 'redeemed') {
            return res.status(400).json({ success: false, error: 'Token already redeemed' })
        }

        if (redeemToken.status === 'expired' || new Date() > redeemToken.expireAt) {
            redeemToken.status = 'expired'
            await redeemToken.save()
            return res.status(400).json({ success: false, error: 'Token expired' })
        }

        // Get inventory item
        const inventory = await Inventory.findById(redeemToken.inventoryId).populate('rewardId')

        if (!inventory || inventory.status !== 'unused' || inventory.remainingUses <= 0) {
            return res.status(400).json({ success: false, error: 'Item not available' })
        }

        // Update redeem token
        redeemToken.status = 'redeemed'
        redeemToken.redeemedAt = new Date()
        redeemToken.redeemedByAdminId = req.user.userId
        await redeemToken.save()

        // Update inventory - decrease usage count
        inventory.remainingUses -= 1
        if (inventory.remainingUses <= 0) {
            // Delete inventory item when used up
            await Inventory.findByIdAndDelete(inventory._id)
        } else {
            await inventory.save()
        }

        res.json({
            success: true,
            reward: inventory.rewardId,
            redeemedAt: redeemToken.redeemedAt
        })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

// Wheels CRUD
router.get('/wheels', requireAdmin, async (req, res) => {
    try {
        const wheels = await Wheel.find().populate('segments.rewardId')
        res.json({ success: true, wheels })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

router.post('/wheels', requireAdmin, async (req, res) => {
    try {
        const wheel = await Wheel.create(req.body)
        res.json({ success: true, wheel })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

router.put('/wheels/:id', requireAdmin, async (req, res) => {
    try {
        const wheel = await Wheel.findByIdAndUpdate(
            req.params.id,
            { ...req.body, updatedAt: new Date() },
            { new: true }
        )
        res.json({ success: true, wheel })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

router.delete('/wheels/:id', requireAdmin, async (req, res) => {
    try {
        await Wheel.findByIdAndDelete(req.params.id)
        res.json({ success: true })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

// Rewards CRUD
router.get('/rewards', requireAdmin, async (req, res) => {
    try {
        const rewards = await Reward.find()
        res.json({ success: true, rewards })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

router.post('/rewards', requireAdmin, async (req, res) => {
    try {
        const reward = await Reward.create(req.body)
        // Auto-add to wheel
        await addRewardToWheel(reward._id)

        // Auto-balance probabilities for all unlocked rewards
        await autoBalanceProbabilities()

        res.json({ success: true, reward })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

router.put('/rewards/:id', requireAdmin, async (req, res) => {
    try {
        const reward = await Reward.findByIdAndUpdate(req.params.id, req.body, { new: true })

        // If defaultWeight is updated, sync to wheel segments
        if (req.body.defaultWeight !== undefined) {
            await updateRewardWeight(req.params.id, req.body.defaultWeight)
        }

        res.json({ success: true, reward })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

// Update probability and auto-balance others
router.put('/rewards/:id/probability', requireAdmin, async (req, res) => {
    try {
        const { probability } = req.body
        const targetId = req.params.id

        // Get all rewards
        const allRewards = await Reward.find()
        const targetReward = allRewards.find(r => r._id.toString() === targetId)

        if (!targetReward) {
            return res.status(404).json({ success: false, error: 'Reward not found' })
        }

        // Update target reward
        targetReward.probability = probability
        await targetReward.save()

        // Get locked rewards and their total probability
        const lockedRewards = allRewards.filter(r =>
            r._id.toString() !== targetId && r.probabilityLocked === true
        )
        const lockedTotal = lockedRewards.reduce((sum, r) => sum + (r.probability || 0), 0)

        // Calculate remaining probability for unlocked rewards (excluding target)
        const unlockedRewards = allRewards.filter(r =>
            r._id.toString() !== targetId && r.probabilityLocked !== true
        )

        const remainingProb = 100 - probability - lockedTotal
        const equalShare = unlockedRewards.length > 0 ? remainingProb / unlockedRewards.length : 0

        // Update only unlocked rewards with equal share
        for (const reward of unlockedRewards) {
            reward.probability = parseFloat(equalShare.toFixed(2))
            await reward.save()
        }

        res.json({ success: true })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

router.delete('/rewards/:id', requireAdmin, async (req, res) => {
    try {
        await Reward.findByIdAndDelete(req.params.id)
        // Auto-remove from wheel
        await removeRewardFromWheel(req.params.id)
        res.json({ success: true })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

// Sync all rewards to wheel
router.post('/rewards/sync', requireAdmin, async (req, res) => {
    try {
        const wheel = await syncRewardsToWheel()
        res.json({ success: true, wheel })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

// Auto-balance probabilities
router.post('/rewards/auto-balance', requireAdmin, async (req, res) => {
    try {
        await autoBalanceProbabilities()
        res.json({ success: true })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

// Search user by email or username
router.get('/users/search', requireAdmin, async (req, res) => {
    try {
        const { identifier } = req.query

        if (!identifier) {
            return res.status(400).json({ success: false, error: 'Identifier required' })
        }

        const User = require('../../models/User')
        const user = await User.findOne({
            type: 'account',
            $or: [
                { email: identifier },
                { username: identifier }
            ]
        }).select('_id name email username spinsAvailable')

        if (!user) {
            return res.json({ success: false, error: 'User not found' })
        }

        res.json({ success: true, user })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

// Add spins to user
router.post('/users/add-spins', requireAdmin, async (req, res) => {
    try {
        const { userId, spinCount } = req.body

        if (!userId || !spinCount || spinCount < 1) {
            return res.status(400).json({ success: false, error: 'Invalid input' })
        }

        const User = require('../../models/User')
        const user = await User.findById(userId)

        if (!user) {
            return res.status(404).json({ success: false, error: 'User not found' })
        }

        user.spinsAvailable += spinCount
        await user.save()

        res.json({ success: true, user: { _id: user._id, spinsAvailable: user.spinsAvailable } })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

// Update user role (admin only)
router.put('/users/:userId/role', requireAdmin, async (req, res) => {
    try {
        const { userId } = req.params
        const { role } = req.body

        // Validate role - admin cannot be assigned via UI
        if (!['user', 'ctv'].includes(role)) {
            return res.status(400).json({ message: 'Invalid role. Must be: user or ctv. Admin role can only be set directly in database.' })
        }

        // Find user
        const user = await User.findById(userId)
        if (!user) {
            return res.status(404).json({ message: 'User not found' })
        }

        // Prevent changing admin users
        if (user.role === 'admin') {
            return res.status(403).json({ message: 'Cannot modify admin role via UI. Please edit database directly.' })
        }

        // Update role
        const oldRole = user.role || 'user'
        user.role = role
        await user.save()

        res.json({
            message: 'Role updated successfully',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                oldRole,
                newRole: role
            }
        })
    } catch (error) {
        console.error('Error updating user role:', error)
        res.status(500).json({ message: 'Failed to update role' })
    }
})

// Get all users (admin only)
router.get('/users', requireAdmin, async (req, res) => {
    try {
        const { role, search } = req.query
        const filter = { type: 'account' }

        if (role && ['user', 'ctv', 'admin'].includes(role)) {
            filter.role = role
        }

        if (search) {
            filter.$or = [
                { name: new RegExp(search, 'i') },
                { email: new RegExp(search, 'i') },
                { username: new RegExp(search, 'i') }
            ]
        }

        const users = await User.find(filter)
            .select('name email username role createdAt')
            .sort({ createdAt: -1 })
            .limit(100)

        res.json({ users })
    } catch (error) {
        console.error('Error fetching users:', error)
        res.status(500).json({ message: 'Failed to fetch users' })
    }
})

// Get checkins
router.get('/checkins', requireAdmin, async (req, res) => {
    try {
        const { consentMarketing, startDate, endDate } = req.query

        const filter = {}
        if (consentMarketing === 'true') {
            filter.consentMarketing = true
        }
        if (startDate || endDate) {
            filter.createdAt = {}
            if (startDate) filter.createdAt.$gte = new Date(startDate)
            if (endDate) filter.createdAt.$lte = new Date(endDate)
        }

        const checkins = await Checkin.find(filter)
            .populate('userId', 'name email')
            .sort({ createdAt: -1 })
            .limit(100)

        res.json({ success: true, checkins })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

// Helper: Auto-balance probabilities for unlocked rewards
async function autoBalanceProbabilities() {
    const allRewards = await Reward.find()

    // Get locked rewards and their total
    const lockedRewards = allRewards.filter(r => r.probabilityLocked === true)
    const lockedTotal = lockedRewards.reduce((sum, r) => sum + (r.probability || 0), 0)

    // Get unlocked rewards
    const unlockedRewards = allRewards.filter(r => r.probabilityLocked !== true)

    if (unlockedRewards.length === 0) return

    // Calculate equal share for unlocked
    const remainingProb = 100 - lockedTotal
    const equalShare = remainingProb / unlockedRewards.length

    // Update all unlocked rewards (batch update)
    const bulkOps = unlockedRewards.map(reward => ({
        updateOne: {
            filter: { _id: reward._id },
            update: { $set: { probability: parseFloat(equalShare.toFixed(2)) } }
        }
    }))

    if (bulkOps.length > 0) {
        await Reward.bulkWrite(bulkOps)
    }
} module.exports = router
