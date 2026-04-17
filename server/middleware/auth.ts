import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export const JWT_SECRET = 'super-secret-key-for-dev';

export interface AuthRequest extends Request {
    user?: {
        id: number;
        role: string;
        email: string;
    };
}

// Middleware за проверка на автентикация
export const requireAuth = (req: AuthRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Необходим е токен за достъп.' });
    }

    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, JWT_SECRET) as any;
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(403).json({ error: 'Невалиден или изтекъл токен.' });
    }
};

// Middleware за проверка на административни права
export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
        return res.status(401).json({ error: 'Необходим е токен за достъп.' });
    }
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Нямате права за това действие.' });
    }
    next();
};
