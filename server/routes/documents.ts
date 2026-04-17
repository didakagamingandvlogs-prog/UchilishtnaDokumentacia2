import { Router } from "express";
import type Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import multer from 'multer';
import { requireAuth, AuthRequest } from '../middleware/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.join(__dirname, "..", "uploads");
const DOCUMENTS_DIR = path.join(UPLOADS_DIR, "documents");

const upload = multer({ storage: multer.memoryStorage() });

export default function documentsRoutes(db: Database.Database): Router {
  const router = Router();

  router.get("/", requireAuth, (req, res) => {
    const { category, userId, search, sort, order } = req.query;
    let sql = "SELECT * FROM documents";
    const conditions: string[] = [];
    const params: any[] = [];
    if (category) {
      conditions.push("category = ?");
      params.push(category);
    }
    if (userId) {
      conditions.push("userId = ?");
      params.push(userId);
    }
    if (search) {
      conditions.push("(title LIKE ? OR author LIKE ?)");
      params.push(`%${search}%`, `%${search}%`);
    }
    if (conditions.length > 0) sql += " WHERE " + conditions.join(" AND ");
    const validSortFields = ['title', 'category', 'date', 'author', 'fileSize'];
    const sortField = validSortFields.includes(sort as string) ? sort : 'date';
    const sortOrder = order === 'asc' ? 'ASC' : 'DESC';
    sql += ` ORDER BY ${sortField} ${sortOrder}`;
    const docs = db.prepare(sql).all(...params);
    res.json(docs);
  });

  router.get("/:id", requireAuth, (req, res) => {
    const doc = db.prepare("SELECT * FROM documents WHERE id = ?").get(req.params.id);
    if (!doc) return res.status(404).json({ error: "Документът не е намерен." });
    res.json(doc);
  });

  router.get("/download/:id", (req, res) => {
    const doc = db.prepare("SELECT fileName FROM documents WHERE id = ?").get(req.params.id) as any;
    if (!doc) return res.status(404).json({ error: "Документът не е намерен." });
    res.redirect(`/uploads/documents/${doc.fileName}`);
  });

  router.post("/", requireAuth, upload.single('file'), (req: AuthRequest, res) => {
    const { title, category, date, author, userId, fileName, fileSize, fileData } = req.body;
    if (!title || !category || !date || !author || !userId || !fileName || !fileSize) {
      return res.status(400).json({ error: "Всички полета са задължителни." });
    }

    if (req.file) {
      try {
        const filePath = path.join(DOCUMENTS_DIR, fileName);
        fs.writeFileSync(filePath, req.file.buffer);
      } catch (err) {
        return res.status(500).json({ error: "Грешка при запис на файла от форма." });
      }
    } else if (fileData) {
      try {
        const filePath = path.join(DOCUMENTS_DIR, fileName);
        const buffer = Buffer.from(fileData, 'base64');
        fs.writeFileSync(filePath, buffer);
      } catch (err) {
        return res.status(500).json({ error: "Грешка при запис на файла." });
      }
    }
    const info = db.prepare("INSERT INTO documents (title, category, date, author, userId, fileName, fileSize) VALUES (?, ?, ?, ?, ?, ?, ?)").run(title, category, date, author, userId, fileName, fileSize);
    res.status(201).json({ id: info.lastInsertRowid, ...req.body, fileData: undefined });
  });

  router.put("/:id", requireAuth, upload.single('file'), (req: AuthRequest, res) => {
    const currentDoc = db.prepare("SELECT userId FROM documents WHERE id = ?").get(req.params.id) as any;
    if (!currentDoc) return res.status(404).json({ error: "Документът не е намерен." });
    if (req.user?.role !== 'admin' && currentDoc.userId !== req.user?.id) {
      return res.status(403).json({ error: "Нямате права да редактирате този документ." });
    }

    const { title, category, date, author, fileName, fileSize, fileData } = req.body;

    if (req.file) {
      try {
        const filePath = path.join(DOCUMENTS_DIR, fileName);
        fs.writeFileSync(filePath, req.file.buffer);
      } catch (err) {
        return res.status(500).json({ error: "Грешка при запис на файла от форма." });
      }
    } else if (fileData) {
      try {
        const filePath = path.join(DOCUMENTS_DIR, fileName);
        const buffer = Buffer.from(fileData, 'base64');
        fs.writeFileSync(filePath, buffer);
      } catch (err) {
        return res.status(500).json({ error: "Грешка при запис на файла." });
      }
    }

    const info = db.prepare("UPDATE documents SET title = COALESCE(?, title), category = COALESCE(?, category), date = COALESCE(?, date), author = COALESCE(?, author), fileName = COALESCE(?, fileName), fileSize = COALESCE(?, fileSize) WHERE id = ?").run(title, category, date, author, fileName, fileSize, req.params.id);
    if (info.changes === 0) return res.status(404).json({ error: "Документът не е намерен." });
    res.json({ updated: true });
  });

  router.delete("/:id", requireAuth, (req: AuthRequest, res) => {
    const doc = db.prepare("SELECT fileName, userId FROM documents WHERE id = ?").get(req.params.id) as any;
    if (!doc) return res.status(404).json({ error: "Документът не е намерен." });

    if (req.user?.role !== 'admin' && Number(doc.userId) !== Number(req.user?.id)) {
      return res.status(403).json({ error: "Нямате права да изтриете този документ." });
    }

    const info = db.prepare("DELETE FROM documents WHERE id = ?").run(req.params.id);
    if (info.changes > 0) {
      try {
        const filePath = path.join(DOCUMENTS_DIR, doc.fileName);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } catch (err) { }
    }
    res.json({ deleted: true });
  });

  router.delete("/", requireAuth, (req: AuthRequest, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) return res.status(400).json({ error: "Невалиден списък с ID-та." });
    const placeholders = ids.map(() => "?").join(",");
    const files = db.prepare(`SELECT fileName, userId FROM documents WHERE id IN (${placeholders})`).all(...ids) as any[];

    if (req.user?.role !== 'admin') {
      const notOwned = files.some(f => Number(f.userId) !== Number(req.user?.id));
      if (notOwned) {
        return res.status(403).json({ error: "Избрали сте документи, които не са ваши." });
      }
    }

    const info = db.prepare(`DELETE FROM documents WHERE id IN (${placeholders})`).run(...ids);
    if (info.changes > 0) {
      files.forEach(f => {
        try {
          const filePath = path.join(DOCUMENTS_DIR, f.fileName);
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        } catch (err) { }
      });
    }
    res.json({ deleted: info.changes });
  });

  router.get("/:id/download", (req, res) => {
    const doc = db.prepare("SELECT fileName FROM documents WHERE id = ?").get(req.params.id) as any;
    if (!doc) return res.status(404).json({ error: "Документът не е намерен." });

    const filePath = path.join(DOCUMENTS_DIR, doc.fileName);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: "Файлът не съществува на сървъра." });
    }

    res.download(filePath, doc.fileName);
  });

  return router;
}
