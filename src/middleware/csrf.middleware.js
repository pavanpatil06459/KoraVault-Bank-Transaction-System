
const crypto = require('crypto')

function createCsrfToken() {
    return crypto.randomBytes(32).toString('hex')
}

function csrfTokenController(req, res) {
    const token = createCsrfToken()
    const isProduction = process.env.NODE_ENV === 'production'

    res.cookie('csrf-token', token, {
        httpOnly: false,
        secure: isProduction,
        sameSite: isProduction ? 'none' : 'lax',
        path: '/',
        maxAge: 60 * 60 * 1000
    })

    return res.status(200).json({
        csrfToken: token
    })
}

function csrfProtection(req, res, next) {
    const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS'])

    if (safeMethods.has(req.method)) {
        return next()
    }

    const usesCookieAuth = Boolean(req.cookies?.token)
    const hasBearerAuth =
        req.headers.authorization?.startsWith('Bearer ')

    if (!usesCookieAuth || hasBearerAuth) {
        return next()
    }

    const cookieToken = req.cookies?.['csrf-token']
    const headerToken = req.headers['x-csrf-token']

    if (!cookieToken || !headerToken || cookieToken !== headerToken) {
        return res.status(403).json({
            message: 'Invalid CSRF token'
        })
    }

    return next()
}

module.exports = {
    csrfTokenController,
    csrfProtection
}
