const express = require('express')
const router = express.Router()
const bcrypt = require('bcryptjs')
const { signToken } = require('../utils/jwt')
const User = require('../models/User')

// Unified Auth page
router.get('/', (req, res) => {
    // Redirect if already logged in
    if (req.user && req.user.type === 'account') {
        if (req.user.role === 'admin') {
            return res.redirect('/admin/dashboard')
        } else if (req.user.role === 'ctv') {
            return res.redirect('/ctv/dashboard')
        }
        return res.redirect('/')
    }

    res.render('auth', {
        title: 'Đăng nhập / Đăng ký',
        layout: 'main'
    })
})

// Register handler
router.post('/register', async (req, res) => {
    try {
        const { email, password, name, username } = req.body

        // Validate
        if (!email || !password || !name || !username) {
            return res.status(400).json({
                success: false,
                error: 'Vui lòng điền đầy đủ thông tin'
            })
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                error: 'Mật khẩu phải có ít nhất 6 ký tự'
            })
        }

        if (username.length < 3) {
            return res.status(400).json({
                success: false,
                error: 'Username phải có ít nhất 3 ký tự'
            })
        }

        // Check existing email or username
        const existingUser = await User.findOne({ $or: [{ email }, { username }] })
        if (existingUser) {
            if (existingUser.email === email) {
                return res.status(400).json({
                    success: false,
                    error: 'Email đã được sử dụng'
                })
            }
            if (existingUser.username === username) {
                return res.status(400).json({
                    success: false,
                    error: 'Username đã được sử dụng'
                })
            }
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10)

        // Merge guest data if exists
        let guestUser = null
        if (req.user && req.user.type === 'guest') {
            guestUser = req.user
        }

        // Create account user (always role = 'user' for registration)
        const newUser = await User.create({
            type: 'account',
            provider: 'local',
            email,
            username,
            name,
            passwordHash,
            role: 'user',
            spinsAvailable: guestUser ? guestUser.spinsAvailable : 0,
            lastCheckinAt: guestUser ? guestUser.lastCheckinAt : null,
            status: 'active'
        })

        // Merge guest data if exists
        if (guestUser) {
            const Checkin = require('../models/Checkin')
            const Spin = require('../models/Spin')
            const Inventory = require('../models/Inventory')

            await Checkin.updateMany(
                { userId: guestUser._id },
                { userId: newUser._id }
            )
            await Spin.updateMany(
                { userId: guestUser._id },
                { userId: newUser._id }
            )
            await Inventory.updateMany(
                { userId: guestUser._id },
                { userId: newUser._id }
            )

            // Delete guest user
            await User.deleteOne({ _id: guestUser._id })
        }

        // Generate token
        const token = signToken({
            userId: newUser._id.toString(),
            type: 'account',
            email: newUser.email
        })

        res.cookie('session', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 7 * 24 * 60 * 60 * 1000
        })

        res.json({
            success: true,
            redirect: '/'
        })
    } catch (error) {
        console.error('Register error:', error)
        res.status(500).json({
            success: false,
            error: 'Đăng ký thất bại'
        })
    }
})

// Login handler
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body

        // Validate
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                error: 'Vui lòng điền email/username và mật khẩu'
            })
        }

        // Find user by email or username
        const user = await User.findOne({
            $or: [
                { email, type: 'account' },
                { username: email, type: 'account' }
            ]
        })

        if (!user || !user.passwordHash) {
            return res.status(401).json({
                success: false,
                error: 'Email/username hoặc mật khẩu không đúng'
            })
        }

        // Verify password
        const isValid = await bcrypt.compare(password, user.passwordHash)
        if (!isValid) {
            return res.status(401).json({
                success: false,
                error: 'Email hoặc mật khẩu không đúng'
            })
        }

        // Generate token
        const token = signToken({
            userId: user._id.toString(),
            type: 'account',
            email: user.email
        })

        res.cookie('session', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000
        })

        // Redirect based on role
        let redirect = '/'
        if (user.role === 'admin') {
            redirect = '/admin/dashboard'
        } else if (user.role === 'ctv') {
            redirect = '/ctv/dashboard'
        }

        res.json({
            success: true,
            redirect
        })
    } catch (error) {
        console.error('Login error:', error)
        res.status(500).json({
            success: false,
            error: 'Đăng nhập thất bại'
        })
    }
})

// Logout
router.post('/logout', (req, res) => {
    res.clearCookie('session')
    res.json({ success: true })
})

module.exports = router
