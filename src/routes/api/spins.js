const express = require('express')
const router = express.Router()
const User = require('../../models/User')
const Wheel = require('../../models/Wheel')
const Spin = require('../../models/Spin')
const Inventory = require('../../models/Inventory')
const Reward = require('../../models/Reward')
const { weightedRandom, weightedRandomByProbability, checkRateLimit } = require('../../utils/helpers')
const { requireAuth } = require('../../middleware/guards')

// Create spin
router.post('/', requireAuth, async (req, res) => {
    try {
        // Rate limit - increased to 100 attempts per minute for testing
        const rateLimitKey = `spin:${req.user.userId}`
        const rateLimit = checkRateLimit(rateLimitKey, 100, 60 * 1000)

        if (!rateLimit.allowed) {
            return res.status(429).json({
                success: false,
                error: 'Too many spin attempts. Please wait a moment.'
            })
        }

        // Get user and check spins available
        const user = await User.findById(req.user.userId)

        if (user.spinsAvailable <= 0) {
            return res.status(400).json({
                success: false,
                error: 'No spins available'
            })
        }

        // Get wheel with populated rewards
        const wheel = await Wheel.findOne().populate('segments.rewardId')
        if (!wheel) {
            return res.status(404).json({
                success: false,
                error: 'No wheel found'
            })
        }

        // Atomic decrement spins
        const updatedUser = await User.findOneAndUpdate(
            { _id: req.user.userId, spinsAvailable: { $gt: 0 } },
            { $inc: { spinsAvailable: -1 } },
            { new: true }
        )

        if (!updatedUser) {
            return res.status(400).json({
                success: false,
                error: 'Failed to decrement spins'
            })
        }

        // Weighted random selection based on reward probability
        const result = await weightedRandomByProbability(wheel.segments)

        if (result.index === -1 || result === -1) {
            // No available segments - refund spin
            await User.findByIdAndUpdate(req.user.userId, { $inc: { spinsAvailable: 1 } })
            return res.status(400).json({
                success: false,
                error: 'No available prizes'
            })
        }

        const selectedSegment = wheel.segments[result.index]

        // Decrement stock
        if (selectedSegment.stock > 0) {
            wheel.segments[result.index].stock -= 1
            await wheel.save()
        }

        // Create spin record
        const spin = await Spin.create({
            userId: req.user.userId,
            wheelId: wheel._id,
            rewardId: selectedSegment.rewardId,
            segmentId: selectedSegment.segmentId,
            resultMeta: {
                rand: result.rand,
                weightSnapshot: result.totalWeight
            }
        })

        // Create inventory item only if reward exists and isReward=true
        let inventoryItem = null
        let hasInventory = false

        if (selectedSegment.rewardId) {
            const reward = await Reward.findById(selectedSegment.rewardId)

            // Only create inventory if this is actually a reward (isReward must be explicitly true)
            if (reward && reward.isReward === true) {
                // Check if user already has this reward (unused)
                const existingItem = await Inventory.findOne({
                    userId: req.user.userId,
                    rewardId: reward._id,
                    status: 'unused'
                })

                console.log('Inventory check:', {
                    userId: req.user.userId,
                    rewardId: reward._id,
                    rewardName: reward.name,
                    existingItem: existingItem ? 'FOUND' : 'NOT FOUND',
                    existingUses: existingItem?.remainingUses
                })

                if (existingItem) {
                    // Add to existing item
                    const oldUses = existingItem.remainingUses
                    existingItem.remainingUses += reward.usageCount
                    console.log(`Merging: ${oldUses} + ${reward.usageCount} = ${existingItem.remainingUses}`)

                    // Update expiration if needed
                    if (reward.expireAfterHours) {
                        const newExpireAt = new Date(Date.now() + reward.expireAfterHours * 60 * 60 * 1000)
                        if (!existingItem.expireAt || newExpireAt > existingItem.expireAt) {
                            existingItem.expireAt = newExpireAt
                        }
                    }

                    await existingItem.save()
                    inventoryItem = existingItem
                    console.log('✅ Merged successfully')
                } else {
                    console.log('Creating new inventory item')
                    // Create new item
                    let expireAt = null
                    if (reward.expireAfterHours) {
                        expireAt = new Date(Date.now() + reward.expireAfterHours * 60 * 60 * 1000)
                    }

                    inventoryItem = await Inventory.create({
                        userId: req.user.userId,
                        rewardId: reward._id,
                        spinId: spin._id,
                        status: 'unused',
                        remainingUses: reward.usageCount,
                        expireAt
                    })
                }
                hasInventory = true
            }
        }

        // Populate reward for response
        await spin.populate('rewardId')

        res.json({
            success: true,
            spin: {
                id: spin._id,
                segment: selectedSegment,
                reward: spin.rewardId,
                hasInventory: hasInventory, // Tell frontend if inventory was created
                createdAt: spin.createdAt
            },
            spinsRemaining: updatedUser.spinsAvailable
        })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

// Get my spins
router.get('/me', requireAuth, async (req, res) => {
    try {
        const spins = await Spin.find({ userId: req.user.userId })
            .populate('rewardId')
            .sort({ createdAt: -1 })
            .limit(20)

        res.json({
            success: true,
            spins
        })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

module.exports = router
