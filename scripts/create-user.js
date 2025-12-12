require('dotenv').config()
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const User = require('../src/models/User')
const readline = require('readline')

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
})

function question(prompt) {
    return new Promise((resolve) => {
        rl.question(prompt, (answer) => {
            resolve(answer)
        })
    })
}

async function createUser() {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI)
        console.log('✅ Connected to MongoDB\n')

        // Get user information
        const email = await question('Email: ')
        const username = await question('Username: ')
        const name = await question('Name: ')
        const password = await question('Password: ')
        const roleInput = await question('Role (user/ctv/admin) [user]: ')
        const role = roleInput.trim() || 'user'

        // Validate
        if (!email || !username || !name || !password) {
            console.error('❌ All fields are required!')
            process.exit(1)
        }

        if (!['user', 'ctv', 'admin'].includes(role)) {
            console.error('❌ Invalid role! Must be: user, ctv, or admin')
            process.exit(1)
        }

        if (password.length < 6) {
            console.error('❌ Password must be at least 6 characters!')
            process.exit(1)
        }

        // Check if user already exists
        const existingUser = await User.findOne({ $or: [{ email }, { username }] })
        if (existingUser) {
            if (existingUser.email === email) {
                console.error('❌ Email already exists!')
            }
            if (existingUser.username === username) {
                console.error('❌ Username already exists!')
            }
            process.exit(1)
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10)

        // Create user
        const newUser = await User.create({
            type: 'account',
            provider: 'local',
            email,
            username,
            name,
            passwordHash,
            role,
            spinsAvailable: 0,
            status: 'active'
        })

        console.log('\n✅ User created successfully!')
        console.log('\n📝 User details:')
        console.log(`ID: ${newUser._id}`)
        console.log(`Email: ${newUser.email}`)
        console.log(`Username: ${newUser.username}`)
        console.log(`Name: ${newUser.name}`)
        console.log(`Role: ${newUser.role}`)
        console.log(`Password: ${password}`)

        process.exit(0)
    } catch (error) {
        console.error('❌ Create user failed:', error)
        process.exit(1)
    }
}

createUser()
