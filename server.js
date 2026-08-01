const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

const dbPath = path.join(__dirname, 'database.json');

// İlk açılıfta varsayılan verileri oluştur
if (!fs.existsSync(dbPath)) {
  const initialData = {
    profile: {
      name: "Ruthless",
      avatarUrl: "https://cdn-icons-png.flaticon.com/512/847/847969.png"
    },
    keys: []
  };
  fs.writeFileSync(dbPath, JSON.stringify(initialData, null, 2), 'utf8');
}

function getDb() {
  return JSON.parse(fs.readFileSync(dbPath, 'utf8'));
}

function saveDb(data) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf8');
}

// 1. Müşteri Botlarının Key Sorgulama Endpoint'i
app.post('/api/verify', (req, res) => {
  const { licenseKey } = req.body;
  const db = getDb();
  const found = db.keys.find(k => k.key === licenseKey);

  if (!found) return res.status(404).json({ valid: false, reason: "KEY_NOT_FOUND" });
  if (found.status !== "active") return res.status(403).json({ valid: false, reason: "KEY_REVOKED" });

  return res.json({ valid: true, client: found.client, botType: found.botType });
});

// 2. Senin Masaüstü Panelin İçin Yönetim Endpoint'leri
app.get('/api/data', (req, res) => res.json(getDb()));

app.post('/api/profile', (req, res) => {
  const db = getDb();
  db.profile = req.body;
  saveDb(db);
  res.json(db.profile);
});

app.post('/api/keys', (req, res) => {
  const db = getDb();
  db.keys.unshift(req.body);
  saveDb(db);
  res.json(db.keys);
});

app.post('/api/keys/toggle', (req, res) => {
  const { key } = req.body;
  const db = getDb();
  const index = db.keys.findIndex(k => k.key === key);
  if (index !== -1) {
    db.keys[index].status = db.keys[index].status === "active" ? "revoked" : "active";
    saveDb(db);
  }
  res.json(db.keys);
});

app.delete('/api/keys/:key', (req, res) => {
  const db = getDb();
  db.keys = db.keys.filter(k => k.key !== req.params.key);
  saveDb(db);
  res.json(db.keys);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Lisans API ${PORT} portunda aktif.`));