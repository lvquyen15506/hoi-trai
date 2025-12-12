require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');

async function changeUserRole() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected to MongoDB');

        // Lấy tham số từ command line
        const email = process.argv[2];
        const newRole = process.argv[3];

        if (!email || !newRole) {
            console.log('\n📖 Cách sử dụng:');
            console.log('node scripts/change-user-role.js <email> <role>');
            console.log('\nVí dụ:');
            console.log('node scripts/change-user-role.js lvquyen1006@gmail.com admin');
            console.log('\nRole hợp lệ: user, ctv, admin');
            process.exit(1);
        }

        if (!['user', 'ctv', 'admin'].includes(newRole)) {
            console.log('❌ Role không hợp lệ. Chỉ chấp nhận: user, ctv, admin');
            process.exit(1);
        }

        // Tìm user
        const user = await User.findOne({ email: email.toLowerCase() });

        if (!user) {
            console.log(`❌ Không tìm thấy user với email: ${email}`);
            process.exit(1);
        }

        const oldRole = user.role || 'user';
        user.role = newRole;
        await user.save();

        console.log('\n✅ Đã cập nhật quyền thành công!');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log(`👤 User: ${user.name}`);
        console.log(`📧 Email: ${user.email}`);
        console.log(`🔄 Quyền cũ: ${oldRole}`);
        console.log(`✨ Quyền mới: ${newRole}`);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    } catch (error) {
        console.error('❌ Lỗi:', error.message);
    } finally {
        await mongoose.connection.close();
        console.log('🔌 Đã đóng kết nối database');
    }
}

changeUserRole();
