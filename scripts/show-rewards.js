require('dotenv').config()
const mongoose = require('mongoose')
const Reward = require('../src/models/Reward')

async function showRewards() {
    try {
        await mongoose.connect(process.env.MONGODB_URI)

        const rewards = await Reward.find().sort({ name: 1 })

        console.log('\n📋 All Rewards:')
        console.log('─'.repeat(80))

        rewards.forEach(r => {
            const isRewardIcon = r.isReward === true ? '🎁' : '❌'
            console.log(`${isRewardIcon} ${r.name.padEnd(30)} | isReward: ${r.isReward} | stock: ${r.stock}`)
        })

        console.log('─'.repeat(80))
        process.exit(0)
    } catch (error) {
        console.error('❌ Error:', error)
        process.exit(1)
    }
}

showRewards()
