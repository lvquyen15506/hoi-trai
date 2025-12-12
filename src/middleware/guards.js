exports.requireAuth = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ error: 'Unauthorized' })
    }
    next()
}

exports.requireAdmin = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ error: 'Unauthorized' })
    }
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Forbidden' })
    }
    next()
}

exports.requireAdminView = (req, res, next) => {
    if (!req.user) {
        return res.redirect('/auth?redirect=/admin/dashboard')
    }
    if (req.user.role !== 'admin') {
        return res.redirect('/auth?redirect=/admin/dashboard')
    }
    next()
}

exports.requireCTV = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ error: 'Unauthorized' })
    }
    if (req.user.role !== 'ctv' && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Forbidden' })
    }
    next()
}

exports.requireCTVView = (req, res, next) => {
    if (!req.user) {
        return res.redirect('/auth?redirect=/ctv/dashboard')
    }
    if (req.user.role !== 'ctv' && req.user.role !== 'admin') {
        return res.redirect('/auth?redirect=/ctv/dashboard')
    }
    next()
}
