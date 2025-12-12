require('dotenv').config()
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const User = require('../src/models/User')

/**
 * Script to add new user with specific role
 * Usage: node scripts/add-admin.js <email> <password> <name> [role]
 * Roles: user, ctv, admin (default: admin)
 * Examples:
 *   node scripts/add-admin.js admin@example.com pass123 "Admin" admin
 *   node scripts/add-admin.js ctv@example.com pass123 "CTV User" ctv
 *   node scripts/add-admin.js user@example.com pass123 "Normal User" user
 */

async function addAdmin() {
    try {
        // Get arguments
        const email = process.argv[2]
        const password = process.argv[3]
        const name = process.argv[4] || 'User'
        const role = process.argv[5] || 'admin'

        // Validate input
        if (!email || !password) {
            console.error('❌ Usage: node scripts/add-admin.js <email> <password> [name] [role]')
            console.error('   Roles: user, ctv, admin (default: admin)')
            console.error('   Examples:')
            console.error('     node scripts/add-admin.js admin@example.com pass123 "Admin" admin')
            console.error('     node scripts/add-admin.js ctv@example.com pass123 "CTV User" ctv')
            process.exit(1)
        }

        if (!['user', 'ctv', 'admin'].includes(role)) {
            console.error('❌ Role must be: user, ctv, or admin')
            process.exit(1)
        }

        if (password.length < 6) {
            console.error('❌ Password must be at least 6 characters')
            process.exit(1)
        }

        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI)
        console.log('✅ Connected to MongoDB')

        // Check if email already exists
        const existingUser = await User.findOne({ email })
        if (existingUser) {
            console.error(`❌ User with email ${email} already exists`)
            process.exit(1)
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10)
        console.log('\n🔐 Password hash generated')

        // Create user with role
        const user = await User.create({
            type: 'account',
            provider: 'local',
            email: email,
            name: name,
            passwordHash: passwordHash,
            role: role,
            spinsAvailable: 0,
            status: 'active',
        })

        const roleEmoji = role === 'admin' ? '👑' : role === 'ctv' ? '👥' : '👤'
        const roleName = role === 'admin' ? 'Admin' : role === 'ctv' ? 'Cộng tác viên' : 'User'

        console.log(`\n✅ ${roleName} created successfully!`)
        console.log(`\n📝 ${roleName} details:`)
        console.log(`   ${roleEmoji} Role: ${role}`)
        console.log(`   ID: ${user._id}`)
        console.log(`   Email: ${user.email}`)
        console.log(`   Name: ${user.name}`)
        console.log(`   Password: ${password}`)
        console.log(`   Hash: ${passwordHash}`)
        console.log('\n🔒 Keep these credentials safe!')

        if (role === 'admin') {
            console.log('\n🚀 Login at: http://localhost:3000/admin/login')
        } else if (role === 'ctv') {
            console.log('\n🚀 Login at: http://localhost:3000/ctv/login')
        }

        process.exit(0)
    } catch (error) {
        console.error('❌ Failed to create admin:', error)
        process.exit(1)
    }
}

addAdmin()
