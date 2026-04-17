import { Router } from "express";
import type Database from "better-sqlite3";
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { JWT_SECRET, requireAuth, requireAdmin, AuthRequest } from '../middleware/auth';
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import multer from 'multer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
const AVATARS_DIR = path.join(UPLOADS_DIR, 'avatars');
const DOCUMENTS_DIR = path.join(UPLOADS_DIR, 'documents');

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, AVATARS_DIR);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'avatar-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB лимит
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Само изображения са разрешени!'));
    }
  }
});

export default function usersRoutes(db: Database.Database): Router {
  const router = Router();

  router.get("/", requireAuth, requireAdmin, (_req, res) => {
    const users = db.prepare("SELECT id, name, email, role, avatar, createdAt FROM users").all();
    res.json(users);
  });

  router.get("/me", requireAuth, (req: AuthRequest, res) => {
    const user = db.prepare("SELECT id, name, email, role, avatar, createdAt FROM users WHERE id = ?").get(req.user?.id);
    if (!user) return res.status(404).json({ error: "Потребителят не е намерен." });
    res.json(user);
  });

  router.get("/:id", requireAuth, (req, res) => {
    const user = db.prepare("SELECT id, name, email, role, avatar, createdAt FROM users WHERE id = ?").get(req.params.id);
    if (!user) return res.status(404).json({ error: "Потребителят не е намерен." });
    res.json(user);
  });

  router.post("/login", (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Имейл и парола са задължителни." });

    const user = db.prepare("SELECT id, name, email, password, role, avatar FROM users WHERE email = ?").get(email) as any;

    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: "Невалиден имейл или парола." });
    }

    // Премахваме паролата от отговора за сигурност
    const { password: _, ...userWithoutPassword } = user;
    const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ ...userWithoutPassword, token });
  });

  router.post("/register", (req, res) => {
    const { name, email, password, role, avatar } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: "Име, имейл и парола са задължителни." });
    try {
      const hashedPassword = bcrypt.hashSync(password, 10);
      const info = db.prepare("INSERT INTO users (name, email, password, role, avatar) VALUES (?, ?, ?, ?, ?)").run(name, email, hashedPassword, role || 'user', avatar || null);
      const token = jwt.sign({ id: Number(info.lastInsertRowid), role: role || 'user', email }, JWT_SECRET, { expiresIn: '7d' });
      res.status(201).json({ id: info.lastInsertRowid, name, email, role: role || 'user', token });
    } catch (err) {
      res.status(400).json({ error: "Имейл адресът вече съществува." });
    }
  });

  router.post("/", requireAuth, requireAdmin, (req, res) => {
    const { name, email, password, role, avatar } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: "Име, имейл и парола са задължителни." });
    try {
      const hashedPassword = bcrypt.hashSync(password, 10);
      const info = db.prepare("INSERT INTO users (name, email, password, role, avatar) VALUES (?, ?, ?, ?, ?)").run(name, email, hashedPassword, role || 'user', avatar || null);
      res.status(201).json({ id: info.lastInsertRowid, name, email, role: role || 'user' });
    } catch (err) {
      res.status(400).json({ error: "Имейл адресът вече съществува." });
    }
  });

  router.put("/profile", requireAuth, upload.single('avatar'), (req: AuthRequest, res) => {
    const userId = req.user?.id;
    const { name, email, password } = req.body;
    let avatarUrl = undefined;

    if (req.file) {
      // Изтриваме стария аватар, ако съществува локално
      const user = db.prepare("SELECT avatar FROM users WHERE id = ?").get(userId) as any;
      if (user && user.avatar && user.avatar.startsWith('/uploads/avatars/')) {
        try {
          const oldPath = path.join(__dirname, '..', user.avatar.replace(/^\//, ''));
          if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
        } catch (err) { }
      }
      avatarUrl = `/uploads/avatars/${req.file.filename}`;
    }

    try {
      if (password) {
        const hashedPassword = bcrypt.hashSync(password, 10);
        db.prepare("UPDATE users SET name = COALESCE(?, name), email = COALESCE(?, email), password = ?, avatar = COALESCE(?, avatar) WHERE id = ?").run(name, email, hashedPassword, avatarUrl, userId);
      } else {
        db.prepare("UPDATE users SET name = COALESCE(?, name), email = COALESCE(?, email), avatar = COALESCE(?, avatar) WHERE id = ?").run(name, email, avatarUrl, userId);
      }
      const updatedUser = db.prepare("SELECT id, name, email, role, avatar FROM users WHERE id = ?").get(userId);
      res.json(updatedUser);
    } catch (err) {
      res.status(400).json({ error: "Грешка при обновяване на профила." });
    }
  });

  router.post("/change-password", requireAuth, (req: AuthRequest, res) => {
    const userId = req.user?.id;
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) return res.status(400).json({ error: "Всички полета са задължителни." });
    const user = db.prepare("SELECT password FROM users WHERE id = ?").get(userId) as any;
    if (!user || !bcrypt.compareSync(oldPassword, user.password)) return res.status(401).json({ error: "Текущата парола е невалидна." });
    const hashedNewPassword = bcrypt.hashSync(newPassword, 10);
    db.prepare("UPDATE users SET password = ? WHERE id = ?").run(hashedNewPassword, userId);
    res.json({ success: true });
  });

  router.put("/password", requireAuth, (req: AuthRequest, res) => {
    const userId = req.user?.id;
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return res.status(400).json({ error: "Всички полета са задължителни." });
    const user = db.prepare("SELECT password FROM users WHERE id = ?").get(userId) as any;
    if (!user || !bcrypt.compareSync(currentPassword, user.password)) return res.status(401).json({ error: "Текущата парола е невалидна." });
    const hashedNewPassword = bcrypt.hashSync(newPassword, 10);
    db.prepare("UPDATE users SET password = ? WHERE id = ?").run(hashedNewPassword, userId);
    res.json({ success: true });
  });

  router.put("/:id", requireAuth, requireAdmin, (req, res) => {
    const { name, email, role, avatar, password } = req.body;
    let info;
    if (password) {
      const hashedPassword = bcrypt.hashSync(password, 10);
      info = db.prepare("UPDATE users SET name = COALESCE(?, name), email = COALESCE(?, email), role = COALESCE(?, role), avatar = COALESCE(?, avatar), password = ? WHERE id = ?").run(name, email, role, avatar, hashedPassword, req.params.id);
    } else {
      info = db.prepare("UPDATE users SET name = COALESCE(?, name), email = COALESCE(?, email), role = COALESCE(?, role), avatar = COALESCE(?, avatar) WHERE id = ?").run(name, email, role, avatar, req.params.id);
    }
    if (info.changes === 0) return res.status(404).json({ error: "Потребителят не е намерен." });
    res.json({ updated: true });
  });

  router.delete("/:id", requireAuth, requireAdmin, (req, res) => {
    const id = req.params.id;

    // Вземаме всички документи на този потребител
    const docs = db.prepare("SELECT fileName FROM documents WHERE userId = ?").all(id) as any[];

    // Изтриваме самите документи от базата първо
    db.prepare("DELETE FROM documents WHERE userId = ?").run(id);

    // Изтриваме самите файлове от диска
    docs.forEach(doc => {
      try {
        const filePath = path.join(DOCUMENTS_DIR, doc.fileName);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } catch (err) { }
    });

    const info = db.prepare("DELETE FROM users WHERE id = ?").run(id);
    if (info.changes === 0) return res.status(404).json({ error: "Потребителят не е намерен." });
    res.json({ deleted: true });
  });

  router.delete("/", requireAuth, requireAdmin, (req, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) return res.status(400).json({ error: "Невалиден списък с ID-та." });
    const placeholders = ids.map(() => "?").join(",");

    // Вземаме документите първо
    const docs = db.prepare(`SELECT fileName FROM documents WHERE userId IN (${placeholders})`).all(...ids) as any[];

    // Изтриваме самите документи
    db.prepare(`DELETE FROM documents WHERE userId IN (${placeholders})`).run(...ids);

    // Изтриваме системните файлове към документите
    docs.forEach(doc => {
      try {
        const filePath = path.join(DOCUMENTS_DIR, doc.fileName);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } catch (err) { }
    });

    const info = db.prepare(`DELETE FROM users WHERE id IN (${placeholders})`).run(...ids);
    res.json({ deleted: info.changes });
  });

  return router;
}
