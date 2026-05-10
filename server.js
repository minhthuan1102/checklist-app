const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, 'uploads');
const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, 'checklist.db');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.exec(`
CREATE TABLE IF NOT EXISTS checklist_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ngay TEXT,
  line TEXT,
  khu_vuc TEXT,
  nguoi_kiem_tra TEXT,
  thiet_bi TEXT,
  hang_muc TEXT,
  tieu_chuan TEXT,
  ket_qua TEXT,
  muc_do TEXT,
  ghi_chu TEXT,
  phu_trach TEXT,
  han_hoan_thanh TEXT,
  image_name TEXT,
  image_url TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
`);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const safeOriginal = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, Date.now() + '-' + safeOriginal);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Chỉ cho phép upload hình ảnh'));
  }
});

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(UPLOAD_DIR));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

app.get('/api/items', (req, res) => {
  const rows = db.prepare('SELECT * FROM checklist_items ORDER BY id DESC').all();
  res.json(rows);
});

app.post('/api/items', upload.single('image'), (req, res) => {
  const b = req.body;
  const imageName = req.file ? req.file.originalname : '';
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : '';

  const stmt = db.prepare(`
    INSERT INTO checklist_items
    (ngay, line, khu_vuc, nguoi_kiem_tra, thiet_bi, hang_muc, tieu_chuan, ket_qua, muc_do, ghi_chu, phu_trach, han_hoan_thanh, image_name, image_url)
    VALUES (@ngay, @line, @khu_vuc, @nguoi_kiem_tra, @thiet_bi, @hang_muc, @tieu_chuan, @ket_qua, @muc_do, @ghi_chu, @phu_trach, @han_hoan_thanh, @image_name, @image_url)
  `);

  const info = stmt.run({
    ngay: b.ngay || '',
    line: b.line || '',
    khu_vuc: b.khu_vuc || '',
    nguoi_kiem_tra: b.nguoi_kiem_tra || '',
    thiet_bi: b.thiet_bi || '',
    hang_muc: b.hang_muc || '',
    tieu_chuan: b.tieu_chuan || '',
    ket_qua: b.ket_qua || 'OK',
    muc_do: b.muc_do || 'Thấp',
    ghi_chu: b.ghi_chu || '',
    phu_trach: b.phu_trach || '',
    han_hoan_thanh: b.han_hoan_thanh || '',
    image_name: imageName,
    image_url: imageUrl
  });

  const row = db.prepare('SELECT * FROM checklist_items WHERE id = ?').get(info.lastInsertRowid);
  res.json(row);
});

app.delete('/api/items/:id', (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT * FROM checklist_items WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ error: 'Không tìm thấy dữ liệu' });

  db.prepare('DELETE FROM checklist_items WHERE id = ?').run(id);
  if (row.image_url) {
    const imgPath = path.join(UPLOAD_DIR, path.basename(row.image_url));
    if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
  }
  res.json({ ok: true });
});

app.get('/api/export.csv', (req, res) => {
  const rows = db.prepare('SELECT * FROM checklist_items ORDER BY id ASC').all();
  const headers = ['STT','Ngay','Line','Khu vuc','Nguoi kiem tra','Thiet bi','Hang muc','Tieu chuan','Ket qua','Muc do','Ghi chu','Nguoi phu trach','Han hoan thanh','Ten file hinh anh','Link hinh anh','Thoi gian tao'];
  const csvRows = [headers];
  rows.forEach((r, idx) => {
    csvRows.push([idx + 1, r.ngay, r.line, r.khu_vuc, r.nguoi_kiem_tra, r.thiet_bi, r.hang_muc, r.tieu_chuan, r.ket_qua, r.muc_do, r.ghi_chu, r.phu_trach, r.han_hoan_thanh, r.image_name, r.image_url, r.created_at]);
  });
  const csv = '\uFEFF' + csvRows.map(row => row.map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="checklist-thiet-bi.csv"');
  res.send(csv);
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Checklist server running on port ${PORT}`);
  console.log(`DATA_DIR=${DATA_DIR}`);
  console.log(`UPLOAD_DIR=${UPLOAD_DIR}`);
});
