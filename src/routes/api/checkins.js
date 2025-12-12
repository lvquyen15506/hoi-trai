const express = require('express')
const router = express.Router()
const User = require('../../models/User')
const Checkin = require('../../models/Checkin')
const { checkRateLimit } = require('../../utils/helpers')
const { requireAuth } = require('../../middleware/guards')
const { uploadToR2 } = require('../../utils/r2')
const multer = require('multer')
const upload = multer({ storage: multer.memoryStorage() })

// Upload photo endpoint
router.post('/upload-photo', requireAuth, upload.single('photo'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, error: 'No photo provided' })
        }

        const photoKey = `checkins/${req.user.userId}/${Date.now()}.jpg`

        // Upload to R2
        if (process.env.USE_R2 === 'true') {
            await uploadToR2(photoKey, req.file.buffer, 'image/jpeg')
            const photoUrl = `${process.env.R2_PUBLIC_URL}/${photoKey}`

            res.json({
                success: true,
                photoKey: photoKey,
                photoUrl: photoUrl
            })
        } else {
            // Fallback: save as base64 for dev
            const photoBase64 = `data:image/jpeg;base64,${req.file.buffer.toString('base64')}`

            res.json({
                success: true,
                photoKey: photoKey,
                photoUrl: photoBase64
            })
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})// Create checkin
router.post('/', requireAuth, async (req, res) => {
    try {
        const { photoKey, photoUrl, consentMarketing = false } = req.body

        if (!photoKey || !photoUrl) {
            return res.status(400).json({ success: false, error: 'Photo key and URL are required' })
        }

        // Rate limit check
        const rateLimitKey = `checkin:${req.user.userId}`
        const rateLimit = checkRateLimit(rateLimitKey, 1, 60 * 60 * 1000)

        if (!rateLimit.allowed) {
            return res.status(429).json({
                success: false,
                error: 'Too many checkin attempts',
                nextCheckinAt: new Date(rateLimit.resetAt)
            })
        }

        // Check 60 minute rule
        const user = await User.findById(req.user.userId)

        if (user.lastCheckinAt) {
            const timeSinceLastCheckin = Date.now() - user.lastCheckinAt.getTime()
            const minInterval = 60 * 60 * 1000 // 60 minutes

            if (timeSinceLastCheckin < minInterval) {
                const nextCheckinAt = new Date(user.lastCheckinAt.getTime() + minInterval)
                return res.status(400).json({
                    success: false,
                    error: 'Please wait before checking in again',
                    nextCheckinAt
                })
            }
        }

        // Create checkin
        const checkin = await Checkin.create({
            userId: req.user.userId,
            photoUrl,
            photoKey,
            consentMarketing,
            meta: {
                ip: req.ip,
                ua: req.headers['user-agent']
            }
        })

        // Update user: increment spins and update lastCheckinAt
        await User.findByIdAndUpdate(req.user.userId, {
            $inc: { spinsAvailable: 1 },
            lastCheckinAt: new Date()
        })

        res.json({
            success: true,
            checkin: {
                id: checkin._id,
                photoUrl: checkin.photoUrl,
                createdAt: checkin.createdAt
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

// Get my checkins
router.get('/me', requireAuth, async (req, res) => {
    try {
        const checkins = await Checkin.find({ userId: req.user.userId })
            .sort({ createdAt: -1 })
            .limit(20)

        res.json({
            success: true,
            checkins
        })
    } catch (error) {
        res.status(500).json({ success: false, error: error.message })
    }
})

module.exports = router
