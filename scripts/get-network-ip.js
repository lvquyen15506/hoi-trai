const os = require('os');

function getLocalIP() {
    const interfaces = os.networkInterfaces();
    const PORT = process.env.PORT || 3000;

    console.log('🌐 Network Information');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            // Skip internal and non-IPv4 addresses
            if (iface.family === 'IPv4' && !iface.internal) {
                console.log(`\n📱 ${name}:`);
                console.log(`   IP Address: ${iface.address}`);
                console.log(`   Access URL: http://${iface.address}:${PORT}`);
                console.log(`   Subnet: ${iface.netmask}`);
            }
        }
    }

    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('💡 Hướng dẫn:');
    console.log('   1. Copy URL ở trên');
    console.log('   2. Mở trên điện thoại/máy tính khác cùng mạng WiFi');
    console.log('   3. Đảm bảo tắt Firewall hoặc cho phép cổng ' + PORT);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

getLocalIP();
