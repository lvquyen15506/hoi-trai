const express = require('express')
const router = express.Router()

// API routes
router.use('/auth', require('./api/auth'))
router.use('/checkins', require('./api/checkins'))
router.use('/spins', require('./api/spins'))
router.use('/inventory', require('./api/inventory'))
router.use('/redeem-tokens', require('./api/redeemTokens'))
router.use('/admin', require('./api/admin'))

module.exports = router
