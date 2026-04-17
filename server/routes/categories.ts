import { Router } from "express";
import type Database from "better-sqlite3";
import { requireAuth, requireAdmin } from '../middleware/auth';

export default function categoriesRoutes(db: Database.Database): Router {
  const router = Router();

  // GET /api/categories
  router.get("/", requireAuth, (_req, res) => {
    const rows = db.prepare("SELECT * FROM categories ORDER BY id").all();
    res.json(rows);
  });

  // POST /api/categories
  router.post("/", requireAuth, requireAdmin, (req, res) => {
    const { name } = req.body;

    if (!name) return res.status(400).json({ error: "Полето name е задължително." });

    try {
      const info = db.prepare("INSERT INTO categories (name) VALUES (?)").run(name);
      res.status(201).json({ id: info.lastInsertRowid, name });
    } catch (err: any) {
      if (err.code === "SQLITE_CONSTRAINT_UNIQUE") {
        return res.status(409).json({ error: "Категория с това име вече съществува." });
      }
      throw err;
    }
  });

  // PUT /api/categories
  // Добавен endpoint за съвместимост с фронтенда, който изпраща { oldName, newName }
  router.put("/", requireAuth, requireAdmin, (req, res) => {
    const { oldName, newName } = req.body;

    if (!oldName || !newName) return res.status(400).json({ error: "Полетата oldName и newName са задължителни." });

    const oldCategory = db.prepare("SELECT name FROM categories WHERE name = ?").get(oldName) as { name: string } | undefined;
    if (!oldCategory) return res.status(404).json({ error: "Категорията не е намерена." });

    try {
      const updateAll = db.transaction(() => {
        db.prepare("UPDATE categories SET name = ? WHERE name = ?").run(newName, oldName);
        db.prepare("UPDATE documents SET category = ? WHERE category = ?").run(newName, oldCategory.name);
      });

      updateAll();
      res.json({ updated: true });
    } catch (err: any) {
      if (err.code === "SQLITE_CONSTRAINT_UNIQUE") {
        return res.status(409).json({ error: "Категория с това име вече съществува." });
      }
      res.status(500).json({ error: "Грешка при обновяване на категорията." });
    }
  });

  // PUT /api/categories/:id
  router.put("/:id", requireAuth, requireAdmin, (req, res) => {
    const { name } = req.body;

    if (!name) return res.status(400).json({ error: "Полето name е задължително." });

    const oldCategory = db.prepare("SELECT name FROM categories WHERE id = ?").get(req.params.id) as { name: string } | undefined;
    if (!oldCategory) return res.status(404).json({ error: "Категорията не е намерена." });

    const updateAll = db.transaction(() => {
      db.prepare("UPDATE categories SET name = ? WHERE id = ?").run(name, req.params.id);
      db.prepare("UPDATE documents SET category = ? WHERE category = ?").run(name, oldCategory.name);
    });

    updateAll();
    res.json({ updated: true });
  });

  // DELETE /api/categories/:id_or_name
  router.delete("/:id", requireAuth, requireAdmin, (req, res) => {
    const param = req.params.id;

    // Търсим категорията по ID или Име
    const category = db.prepare("SELECT name FROM categories WHERE id = ? OR name = ?").get(param, param) as { name: string } | undefined;

    if (!category) return res.status(404).json({ error: "Категорията не е намерена." });

    try {
      db.transaction(() => {
        // Т.3: Пренасочваме документите към "Некласифицирани" за цялост на данните
        db.prepare("UPDATE documents SET category = 'Некласифицирани' WHERE category = ?").run(category.name);
        db.prepare("DELETE FROM categories WHERE name = ?").run(category.name);
      })();
      res.json({ deleted: true });
    } catch (err) {
      res.status(500).json({ error: "Грешка при изтриване на категория." });
    }
  });

  // За поддръжка на DELETE /api/categories с body
  router.delete("/", requireAuth, requireAdmin, (req, res) => {
    const { id, name } = req.body;
    const target = id || name;
    if (!target) return res.status(400).json({ error: "Id или name е задължително." });

    const category = db.prepare("SELECT name FROM categories WHERE id = ? OR name = ?").get(target, target) as { name: string } | undefined;
    if (!category) return res.status(404).json({ error: "Категорията не е намерена." });

    db.transaction(() => {
      db.prepare("UPDATE documents SET category = 'Некласифицирани' WHERE category = ?").run(category.name);
      db.prepare("DELETE FROM categories WHERE name = ?").run(category.name);
    })();
    res.json({ deleted: true });
  });

  return router;
}
