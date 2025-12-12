require('dotenv').config()
const mongoose = require('mongoose')
const Reward = require('../src/models/Reward')

async function fixRewards() {
    try {
        await mongoose.connect(process.env.MONGODB_URI)
        console.log('✅ Connected to MongoDB')

        // Set isReward=false for rewards with names like "Try Again", "Better Luck"
        const notificationPatterns = ['try again', 'better luck', 'next time', 'sorry', 'oops']

        const rewards = await Reward.find()

        for (const reward of rewards) {
            const isNotification = notificationPatterns.some(pattern =>
                reward.name.toLowerCase().includes(pattern)
            )

            if (isNotification && reward.isReward !== false) {
                reward.isReward = false
                await reward.save()
                console.log(`✅ Set isReward=false for: ${reward.name}`)
            } else if (!isNotification && reward.isReward !== true) {
                reward.isReward = true
                await reward.save()
                console.log(`✅ Set isReward=true for: ${reward.name}`)
            }
        }

        console.log('\n✅ All rewards updated!')
        process.exit(0)
    } catch (error) {
        console.error('❌ Error:', error)
        process.exit(1)
    }
}

fixRewards()
