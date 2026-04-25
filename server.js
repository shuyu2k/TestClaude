const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

const UPLOAD_DIR = path.join(__dirname, 'uploads');
const DATA_FILE = path.join(__dirname, 'items.json');

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '[]');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const name = crypto.randomBytes(16).toString('hex') + ext;
    cb(null, name);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.mimetype);
    cb(ok ? null : new Error('Only JPG, PNG, GIF, or WEBP images are allowed'), ok);
  },
});

const readItems = () => JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
const writeItems = (items) => fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2));

app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(UPLOAD_DIR));

app.get('/api/items', (req, res) => {
  res.json(readItems());
});

app.post('/api/items', upload.single('image'), (req, res) => {
  const { description, price } = req.body;
  if (!req.file) return res.status(400).json({ error: 'Image is required' });
  if (!description || !description.trim()) return res.status(400).json({ error: 'Description is required' });
  const priceNum = parseFloat(price);
  if (Number.isNaN(priceNum) || priceNum < 0) return res.status(400).json({ error: 'Valid price is required' });

  const item = {
    id: crypto.randomBytes(8).toString('hex'),
    description: description.trim(),
    price: priceNum,
    image: `/uploads/${req.file.filename}`,
    createdAt: new Date().toISOString(),
  };
  const items = readItems();
  items.unshift(item);
  writeItems(items);
  res.status(201).json(item);
});

app.delete('/api/items/:id', (req, res) => {
  const items = readItems();
  const idx = items.findIndex((i) => i.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  const [removed] = items.splice(idx, 1);
  writeItems(items);
  const filePath = path.join(__dirname, removed.image);
  fs.promises.unlink(filePath).catch(() => {});
  res.json({ ok: true });
});

app.use((err, req, res, next) => {
  res.status(400).json({ error: err.message });
});

app.listen(PORT, () => {
  console.log(`Marketplace running at http://localhost:${PORT}`);
});
