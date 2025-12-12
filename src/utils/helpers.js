exports.weightedRandom = (segments) => {
    // Filter active segments with stock - handle both plain objects and Mongoose docs
    const available = segments
        .map((seg, index) => ({
            ...seg._doc || seg,  // Extract plain object from Mongoose document
            index
        }))
        .filter(seg => {
            const isActive = seg.isActive === true || seg.isActive === 'true'
            const hasStock = Number(seg.stock) > 0
            return isActive && hasStock
        })

    if (available.length === 0) {
        return -1
    }

    // Calculate total weight - use default weight if undefined
    const totalWeight = available.reduce((sum, seg) => sum + (seg.weight || 10), 0)

    if (totalWeight === 0) {
        // If all weights are 0, return random segment
        const randomIndex = Math.floor(Math.random() * available.length)
        return { index: available[randomIndex].index, rand: 0, totalWeight: 0 }
    }

    // Generate random number
    const rand = Math.random() * totalWeight

    // Find segment
    let cumulative = 0
    for (const seg of available) {
        cumulative += (seg.weight || 10)
        if (rand < cumulative) {
            return { index: seg.index, rand, totalWeight }
        }
    }

    // Fallback to last segment
    return {
        index: available[available.length - 1].index,
        rand,
        totalWeight
    }
}

// Weighted random based on reward probability (0-100%)
exports.weightedRandomByProbability = async (segments) => {
    // Filter active segments with stock AND probability > 0
    const available = segments
        .map((seg, index) => ({
            ...seg._doc || seg,
            index
        }))
        .filter(seg => {
            const isActive = seg.isActive === true || seg.isActive === 'true'
            const hasStock = Number(seg.stock) > 0
            const hasProb = (seg.rewardId?.probability || 0) > 0
            return isActive && hasStock && hasProb
        })

    console.log('Probability-based random:', {
        total: available.length,
        segments: available.map(s => ({
            label: s.label,
            probability: s.rewardId?.probability || 0
        }))
    })

    if (available.length === 0) {
        return -1
    }

    // Use probability from reward, default to equal distribution if not set
    const totalProb = available.reduce((sum, seg) => {
        const prob = seg.rewardId?.probability || 0
        return sum + prob
    }, 0)

    console.log('Total probability:', totalProb)

    // If no probabilities set OR total is 0, filter out 0% items and use equal distribution
    if (totalProb === 0) {
        console.log('Total probability is 0, using equal distribution for non-zero items')
        // This shouldn't happen in production - all rewards should have probability
        const randomIndex = Math.floor(Math.random() * available.length)
        console.log('No probabilities set, random index:', randomIndex)
        return {
            index: available[randomIndex].index,
            rand: 0,
            totalWeight: available.length
        }
    }

    // Generate random number between 0 and total probability
    const rand = Math.random() * totalProb

    console.log('Random number:', rand, '/', totalProb)

    // Find segment based on probability
    let cumulative = 0
    for (const seg of available) {
        const prob = seg.rewardId?.probability || 0
        cumulative += prob
        console.log(`Checking ${seg.label}: prob=${prob}, cumulative=${cumulative}, rand=${rand}`)
        if (rand < cumulative) {
            console.log(`Selected: ${seg.label}`)
            return {
                index: seg.index,
                rand,
                totalWeight: totalProb
            }
        }
    }

    // Fallback to last segment
    return {
        index: available[available.length - 1].index,
        rand,
        totalWeight: totalProb
    }
}

const rateLimitStore = new Map()

exports.checkRateLimit = (key, maxAttempts, windowMs) => {
    const now = Date.now()
    const record = rateLimitStore.get(key)

    if (!record || now > record.resetAt) {
        rateLimitStore.set(key, {
            count: 1,
            resetAt: now + windowMs
        })
        return { allowed: true }
    }

    if (record.count >= maxAttempts) {
        return { allowed: false, resetAt: record.resetAt }
    }

    record.count++
    return { allowed: true }
}

// Clean up old entries
setInterval(() => {
    const now = Date.now()
    for (const [key, record] of rateLimitStore.entries()) {
        if (now > record.resetAt) {
            rateLimitStore.delete(key)
        }
    }
}, 60000)
