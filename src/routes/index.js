const express = require('express')
const router = express.Router()

router.get('/', (req, res) => {
    // Redirect admin/ctv to their dashboard
    if (req.user && req.user.type === 'account') {
        if (req.user.role === 'admin') {
            return res.redirect('/admin/dashboard')
        } else if (req.user.role === 'ctv') {
            return res.redirect('/ctv/dashboard')
        }
    }

    res.render('home', {
        title: 'Event Check-in',
        user: req.user
    })
})

module.exports = router
