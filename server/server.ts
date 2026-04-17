import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { initDatabase } from "./database";
import usersRoutes from "./routes/users";
import categoriesRoutes from "./routes/categories";
import documentsRoutes from "./routes/documents";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

const app = express();
const db = initDatabase();

// Middleware настройки
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Статични файлове (Изтегляне)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// API Маршрути
app.use("/api/users", usersRoutes(db));
app.use("/api/categories", categoriesRoutes(db));
app.use("/api/documents", documentsRoutes(db));

// Стартиране на сървъра
app.listen(PORT, () => {
  console.log(`✓ Сървърът работи на http://localhost:${PORT}`);
});
