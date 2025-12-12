# Hướng dẫn Deploy lên VPS

## Vấn đề đã fix: Bị logout khi đăng nhập

### Nguyên nhân:
- Cookie thiếu thuộc tính `sameSite` - trình duyệt hiện đại yêu cầu phải có
- Secure flag không đúng với môi trường production
- Session cookie chưa được cấu hình đúng

### Đã fix:
✅ Thêm `sameSite: 'strict'` cho production, `'lax'` cho development
✅ Cookie settings đồng bộ trong tất cả routes
✅ Session cookie cũng được cấu hình đúng

## Các bước deploy lên VPS:

### 1. Cấu hình biến môi trường trên VPS

Tạo file `.env` trên VPS với nội dung:

```bash
NODE_ENV=production
PORT=3000

# Database
MONGODB_URI=mongodb://localhost:27017/hoitrai

# QUAN TRỌNG: Đổi các secret này!
JWT_SECRET=your-very-strong-secret-key-here-random-string
SESSION_SECRET=another-strong-secret-for-session

# Nếu dùng domain (không phải IP)
# COOKIE_DOMAIN=yourdomain.com
```

### 2. Đảm bảo chạy với HTTPS

**QUAN TRỌNG**: Vì `secure: true` trong production, bạn CẦN chạy với HTTPS hoặc reverse proxy.

#### Cách 1: Dùng Nginx với SSL (Khuyến nghị)

```nginx
server {
    listen 80;
    server_name yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    ssl_certificate /path/to/ssl/cert.pem;
    ssl_certificate_key /path/to/ssl/key.pem;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

#### Cách 2: Tạm thời test với HTTP (chỉ để test)

Nếu chưa có SSL, tạm thời sửa `.env`:
```
NODE_ENV=development
```

### 3. Kiểm tra MongoDB đang chạy

```bash
sudo systemctl status mongod
sudo systemctl start mongod  # Nếu chưa chạy
```

### 4. Cài đặt dependencies

```bash
cd /path/to/HoiTrai
npm install
```

### 5. Chạy ứng dụng

#### Development mode (để test):
```bash
npm run dev
```

#### Production mode với PM2:
```bash
# Cài PM2 nếu chưa có
npm install -g pm2

# Chạy app
pm2 start src/server.js --name hoitrai

# Tự động chạy khi restart server
pm2 startup
pm2 save

# Xem logs
pm2 logs hoitrai

# Restart app
pm2 restart hoitrai
```

## Kiểm tra sau khi deploy:

1. ✅ Truy cập website qua HTTPS (hoặc HTTP nếu đang test)
2. ✅ Đăng ký tài khoản mới
3. ✅ Đăng xuất và đăng nhập lại
4. ✅ Kiểm tra không bị logout tự động
5. ✅ F12 -> Application -> Cookies -> Kiểm tra cookie `session` có tồn tại

## Troubleshooting:

### Vẫn bị logout:
1. Kiểm tra `NODE_ENV=production` trong `.env`
2. Nếu chưa có SSL, tạm đổi `NODE_ENV=development`
3. Xem logs: `pm2 logs hoitrai`
4. Kiểm tra cookie trong Browser DevTools (F12)

### Cookie không được lưu:
1. Đảm bảo truy cập qua HTTPS nếu `NODE_ENV=production`
2. Kiểm tra domain trong URL có khớp không
3. Clear cookies trong browser và thử lại

### Lỗi MongoDB:
```bash
sudo systemctl status mongod
sudo tail -f /var/log/mongodb/mongod.log
```

## Security Notes:

⚠️ **ĐỔI CÁC SECRET KEYS** trong `.env` trên production!
⚠️ Luôn dùng HTTPS cho production
⚠️ Đảm bảo firewall chỉ mở port 80, 443, 22
