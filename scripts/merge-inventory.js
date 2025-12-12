require('dotenv').config()
const mongoose = require('mongoose')
const Inventory = require('../src/models/Inventory')

async function mergeInventory() {
    try {
        await mongoose.connect(process.env.MONGODB_URI)
        console.log('✅ Connected to MongoDB')

        // Get all unused inventory items
        const items = await Inventory.find({ status: 'unused' })

        // Group by userId + rewardId
        const groups = {}
        for (const item of items) {
            const key = `${item.userId}_${item.rewardId}`
            if (!groups[key]) {
                groups[key] = []
            }
            groups[key].push(item)
        }

        // Merge duplicates
        for (const key in groups) {
            const group = groups[key]
            if (group.length > 1) {
                console.log(`Merging ${group.length} items for ${key}`)

                // Keep first item, merge others into it
                const primary = group[0]
                let totalUses = 0
                let latestExpire = primary.expireAt

                for (const item of group) {
                    totalUses += item.remainingUses
                    if (item.expireAt && (!latestExpire || item.expireAt > latestExpire)) {
                        latestExpire = item.expireAt
                    }
                }

                primary.remainingUses = totalUses
                primary.expireAt = latestExpire
                await primary.save()

                // Delete other items
                for (let i = 1; i < group.length; i++) {
                    await Inventory.findByIdAndDelete(group[i]._id)
                }

                console.log(`✅ Merged into 1 item with ${totalUses} uses`)
            }
        }

        console.log('\n✅ Merge completed!')
        process.exit(0)
    } catch (error) {
        console.error('❌ Error:', error)
        process.exit(1)
    }
}

mergeInventory()
