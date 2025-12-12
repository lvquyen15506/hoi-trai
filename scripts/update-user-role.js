require('dotenv').config()
const mongoose = require('mongoose')
const User = require('../src/models/User')

/**
 * Script to update existing user's role
 * Usage: node scripts/update-user-role.js <email> <new-role>
 * Example: node scripts/update-user-role.js admin@example.com admin
 */

async function updateUserRole() {
    try {
        const email = process.argv[2]
        const newRole = process.argv[3]

        if (!email || !newRole) {
            console.error('❌ Usage: node scripts/update-user-role.js <email> <new-role>')
            console.error('   Roles: user, ctv, admin')
            console.error('   Example: node scripts/update-user-role.js admin@example.com admin')
            process.exit(1)
        }

        if (!['user', 'ctv', 'admin'].includes(newRole)) {
            console.error('❌ Role must be: user, ctv, or admin')
            process.exit(1)
        }

        await mongoose.connect(process.env.MONGODB_URI)
        console.log('✅ Connected to MongoDB')

        const user = await User.findOne({ email })
        if (!user) {
            console.error(`❌ User with email ${email} not found`)
            process.exit(1)
        }

        const oldRole = user.role || 'user'
        user.role = newRole
        await user.save()

        const roleEmoji = newRole === 'admin' ? '👑' : newRole === 'ctv' ? '👥' : '👤'

        console.log('\n✅ User role updated successfully!')
        console.log(`\n📝 User details:`)
        console.log(`   ${roleEmoji} New Role: ${newRole}`)
        console.log(`   Old Role: ${oldRole}`)
        console.log(`   Email: ${user.email}`)
        console.log(`   Name: ${user.name}`)

        if (newRole === 'admin') {
            console.log('\n🚀 Login at: http://localhost:3000/admin/login')
        } else if (newRole === 'ctv') {
            console.log('\n🚀 Login at: http://localhost:3000/ctv/login')
        }

        process.exit(0)
    } catch (error) {
        console.error('❌ Failed to update role:', error)
        process.exit(1)
    }
}

updateUserRole()
