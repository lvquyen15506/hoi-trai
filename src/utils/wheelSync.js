const Wheel = require('../models/Wheel')
const Reward = require('../models/Reward')

/**
 * Sync all rewards to the main wheel
 * Creates wheel if not exists, updates segments based on current rewards
 */
async function syncRewardsToWheel() {
    try {
        // Get all rewards
        const rewards = await Reward.find()

        // Find or create main wheel
        let wheel = await Wheel.findOne()

        if (!wheel) {
            wheel = new Wheel({
                name: 'Main Event Wheel',
                segments: []
            })
        }

        // Build segments from rewards
        const rewardSegments = rewards.map((reward, index) => {
            // Check if segment already exists for this reward
            const existingSegment = wheel.segments.find(
                seg => seg.rewardId && seg.rewardId.toString() === reward._id.toString()
            )

            return {
                segmentId: existingSegment?.segmentId || `seg${index + 1}`,
                rewardId: reward._id,
                label: reward.name.length > 15 ? reward.name.substring(0, 15) : reward.name,
                weight: reward.defaultWeight || 10,
                stock: existingSegment?.stock || 100,
                isActive: existingSegment?.isActive !== undefined ? existingSegment.isActive : true
            }
        })

        // Update wheel segments
        wheel.segments = rewardSegments
        await wheel.save()

        return wheel
    } catch (error) {
        console.error('Error syncing rewards to wheel:', error)
        throw error
    }
}

/**
 * Add a new reward to wheel
 */
async function addRewardToWheel(rewardId) {
    try {
        const reward = await Reward.findById(rewardId)
        if (!reward) return

        let wheel = await Wheel.findOne()
        if (!wheel) {
            return await syncRewardsToWheel()
        }

        // Check if reward already in wheel
        const exists = wheel.segments.some(
            seg => seg.rewardId && seg.rewardId.toString() === rewardId.toString()
        )

        if (!exists) {
            wheel.segments.push({
                segmentId: `seg${Date.now()}`,
                rewardId: reward._id,
                label: reward.name.length > 15 ? reward.name.substring(0, 15) : reward.name,
                weight: reward.defaultWeight || 10,
                stock: 100,
                isActive: true
            })
            await wheel.save()
        }

        return wheel
    } catch (error) {
        console.error('Error adding reward to wheel:', error)
        throw error
    }
}

/**
 * Remove a reward from wheel
 */
async function removeRewardFromWheel(rewardId) {
    try {
        const wheel = await Wheel.findOne()
        if (!wheel) return

        wheel.segments = wheel.segments.filter(
            seg => !seg.rewardId || seg.rewardId.toString() !== rewardId.toString()
        )

        await wheel.save()
        return wheel
    } catch (error) {
        console.error('Error removing reward from wheel:', error)
        throw error
    }
}

/**
 * Update reward weight in wheel
 */
async function updateRewardWeight(rewardId, weight) {
    try {
        await Wheel.updateMany(
            { 'segments.rewardId': rewardId },
            { $set: { 'segments.$[elem].weight': weight } },
            { arrayFilters: [{ 'elem.rewardId': rewardId }] }
        )
    } catch (error) {
        console.error('Error updating reward weight:', error)
        throw error
    }
}

module.exports = {
    syncRewardsToWheel,
    addRewardToWheel,
    removeRewardFromWheel,
    updateRewardWeight
}
