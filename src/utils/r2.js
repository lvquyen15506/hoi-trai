const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3')
const { NodeHttpHandler } = require('@aws-sdk/node-http-handler')
const https = require('https')

const r2Client = new S3Client({
    region: 'auto',
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY
    },
    requestHandler: new NodeHttpHandler({
        httpsAgent: new https.Agent({
            secureOptions: require('constants').SSL_OP_LEGACY_SERVER_CONNECT,
            rejectUnauthorized: false
        })
    })
})

exports.uploadToR2 = async (key, buffer, contentType) => {
    const command = new PutObjectCommand({
        Bucket: process.env.R2_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: contentType
    })

    await r2Client.send(command)
}

exports.getPublicUrl = (key) => {
    return `${process.env.R2_PUBLIC_BASE_URL}/${key}`
}

exports.generatePhotoKey = (userId) => {
    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(7)
    return `checkins/${userId}/${timestamp}-${random}.jpg`
}
