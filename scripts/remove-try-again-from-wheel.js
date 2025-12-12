require('dotenv').config()
const mongoose = require('mongoose')
const Wheel = require('../src/models/Wheel')
const Reward = require('../src/models/Reward')

async function removeTryAgain() {
    try {
        await mongoose.connect(process.env.MONGODB_URI)
        console.log('✅ Connected to MongoDB')

        const wheel = await Wheel.findOne().populate('segments.rewardId')

        if (!wheel) {
            console.log('❌ No wheel found')
            process.exit(1)
        }

        console.log(`\n📊 Current segments: ${wheel.segments.length}`)
        wheel.segments.forEach((s, i) => {
            console.log(`  ${i + 1}. ${s.rewardId?.name || 'Unknown'} (weight: ${s.weight})`)
        })

        // Find Try Again reward
        const tryAgain = await Reward.findOne({ name: /try again/i })

        if (tryAgain) {
            console.log(`\n🔍 Found Try Again reward: ${tryAgain._id}`)

            // Remove from wheel
            const before = wheel.segments.length
            wheel.segments = wheel.segments.filter(s => !s.rewardId._id.equals(tryAgain._id))

            if (wheel.segments.length < before) {
                await wheel.save()
                console.log(`✅ Removed from wheel: ${before} → ${wheel.segments.length} segments`)
            } else {
                console.log('ℹ️  Try Again not found in wheel segments')
            }

            // Also delete the reward
            await Reward.deleteOne({ _id: tryAgain._id })
            console.log('✅ Deleted Try Again reward')
        } else {
            // Just remove any segment with "Try Again" text
            const before = wheel.segments.length
            wheel.segments = wheel.segments.filter(s => {
                const name = s.rewardId?.name || s.label || ''
                return !name.match(/try again/i)
            })

            if (wheel.segments.length < before) {
                await wheel.save()
                console.log(`✅ Removed segments: ${before} → ${wheel.segments.length}`)
            } else {
                console.log('ℹ️  No Try Again segments found')
            }
        }

        console.log('\n✨ Done!')
        process.exit(0)
    } catch (error) {
        console.error('❌ Error:', error)
        process.exit(1)
    }
}

removeTryAgain()
