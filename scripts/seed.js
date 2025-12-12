require('dotenv').config()
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const User = require('../src/models/User')
const Reward = require('../src/models/Reward')
const Wheel = require('../src/models/Wheel')

async function seed() {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI)
        console.log('✅ Connected to MongoDB')

        // Clear existing data
        await User.deleteMany({})
        await Reward.deleteMany({})
        await Wheel.deleteMany({})
        console.log('🗑️  Cleared existing data')

        // Create admin user
        const adminPassword = process.env.ADMIN_PASSWORD || 'Quyen2006.com'
        const adminPasswordHash = await bcrypt.hash(adminPassword, 10)
        const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com'

        const adminUser = await User.create({
            type: 'account',
            provider: 'local',
            email: adminEmail,
            username: 'admin',
            name: 'Administrator',
            passwordHash: adminPasswordHash,
            role: 'admin',
            spinsAvailable: 0,
            status: 'active'
        })

        console.log('\n📝 Admin credentials:')
        console.log(`Email: ${adminEmail}`)
        console.log(`Username: admin`)
        console.log(`Password: ${adminPassword}`)
        console.log('✅ Admin user created')

        // Create empty wheel (no segments - you can add rewards manually)
        const wheel = await Wheel.create({
            name: 'Main Event Wheel',
            segments: [],
        })
        console.log('🎰 Created empty wheel (add rewards via admin panel)')

        console.log('\n✅ Seed completed successfully!')
        console.log('\n📋 Summary:')
        console.log(`- 0 rewards created (add manually via admin panel)`)
        console.log(`- 1 empty wheel created`)
        console.log(`\n🚀 Start the server with: npm run dev`)

        process.exit(0)
    } catch (error) {
        console.error('❌ Seed failed:', error)
        process.exit(1)
    }
}

seed()
