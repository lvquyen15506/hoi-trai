require('dotenv').config()
const express = require('express')
const { engine } = require('express-handlebars')
const path = require('path')
const cookieParser = require('cookie-parser')
const session = require('express-session')
const morgan = require('morgan')
const connectDB = require('./config/database')

const app = express()
const PORT = process.env.PORT || 3000

// Connect to MongoDB
connectDB()

// Handlebars setup
app.engine('handlebars', engine({
    defaultLayout: 'main',
    helpers: {
        json: (context) => JSON.stringify(context),
        eq: (a, b) => a === b,
        formatDate: (date) => new Date(date).toLocaleString('vi-VN'),
    },
    runtimeOptions: {
        allowProtoPropertiesByDefault: true,
        allowProtoMethodsByDefault: true
    }
}))
app.set('view engine', 'handlebars')
app.set('views', path.join(__dirname, 'views'))

// Middleware
app.use(morgan('dev'))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())
app.use(session({
    secret: process.env.SESSION_SECRET || 'session-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax'
    }
}))
app.use(express.static(path.join(__dirname, 'public')))

// Auth middleware
app.use(require('./middleware/auth'))

// Routes
app.use('/', require('./routes/index'))
app.use('/auth', require('./routes/auth'))
app.use('/checkin', require('./routes/checkin'))
app.use('/spin', require('./routes/spin'))
app.use('/inventory', require('./routes/inventory'))
app.use('/history', require('./routes/history'))
app.use('/api', require('./routes/api'))
app.use('/api/ctv', require('./routes/api/ctv'))
app.use('/admin', require('./routes/admin'))
app.use('/ctv', require('./routes/ctv'))

// Error handler
app.use((err, req, res, next) => {
    console.error(err.stack)
    res.status(err.status || 500)

    if (req.xhr || (req.headers.accept && req.headers.accept.includes('application/json'))) {
        res.json({ error: err.message || 'Internal Server Error' })
    } else {
        res.render('error', {
            title: 'Error',
            error: err.message || 'Internal Server Error'
        })
    }
})

// 404 handler
app.use((req, res) => {
    res.status(404).render('error', {
        title: '404 Not Found',
        error: 'Page not found'
    })
})

app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on:`)
    console.log(`   - Local:   http://localhost:${PORT}`)
    console.log(`   - Network: http://192.168.x.x:${PORT}`)
    console.log(`\n💡 To access from other devices on your LAN:`)
    console.log(`   1. Find your IP: ipconfig (Windows) or ifconfig (Mac/Linux)`)
    console.log(`   2. Use that IP on other devices`)
})
