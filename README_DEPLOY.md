# Checklist Cloud Server

## Chạy local
```bash
npm install
npm start
```
Mở: http://localhost:3000

## Deploy lên Render
1. Tạo GitHub repo mới, ví dụ: `checklist-cloud`.
2. Upload toàn bộ source code này lên repo.
3. Vào Render → New → Web Service.
4. Connect GitHub repo.
5. Cấu hình:
   - Runtime/Language: Node
   - Build Command: `npm install`
   - Start Command: `npm start`
6. Advanced → Environment Variables:
   - `DATA_DIR=/var/data`
   - `UPLOAD_DIR=/var/data/uploads`
   - `DB_PATH=/var/data/checklist.db`
7. Advanced → Add Persistent Disk:
   - Mount Path: `/var/data`
   - Size: tùy nhu cầu, ví dụ 1GB hoặc 5GB
8. Create Web Service.

Sau khi deploy xong, Render cấp link dạng:
`https://ten-app.onrender.com`

## Lưu ý
- Nếu không gắn Persistent Disk, database và ảnh có thể mất khi service redeploy/restart.
- Nên thêm login nếu dùng Internet thật trong nhà máy.
- Nên dùng HTTPS/domain riêng nếu dùng lâu dài.
