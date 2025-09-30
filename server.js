import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';

// Configurar variables de entorno
dotenv.config();

// Obtener __dirname en módulos ES6
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Configuración del puerto
const PORT = process.env.PORT || 4000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Middlewares de seguridad y optimización
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", "data:", "blob:"],
            connectSrc: ["'self'"],
            fontSrc: ["'self'"],
            objectSrc: ["'none'"],
            mediaSrc: ["'self'"],
            frameSrc: ["'none'"],
        },
    },
}));

app.use(cors({
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true
}));

app.use(compression());
app.use(express.json());

// Servir archivos estáticos del build de Vite
app.use(express.static(path.join(__dirname, 'dist')));

// API Routes (ejemplo)
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        environment: NODE_ENV,
        port: PORT
    });
});

// Rutas específicas para nuestras páginas HTML
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.get('/lorenz.html', (req, res) => {
    const lorenzPath = path.join(__dirname, 'dist', 'lorenz.html');
    if (existsSync(lorenzPath)) {
        res.sendFile(lorenzPath);
    } else {
        res.status(404).send('Página no encontrada: lorenz.html no existe en el build');
    }
});

app.get('/rossler.html', (req, res) => {
    const rosslerPath = path.join(__dirname, 'dist', 'rossler.html');
    if (existsSync(rosslerPath)) {
        res.sendFile(rosslerPath);
    } else {
        res.status(404).send('Página no encontrada: rossler.html no existe en el build');
    }
});

app.get('/chua.html', (req, res) => {
    const chuaPath = path.join(__dirname, 'dist', 'chua.html');
    if (existsSync(chuaPath)) {
        res.sendFile(chuaPath);
    } else {
        res.status(404).send('Página no encontrada: chua.html no existe en el build');
    }
});

app.get('/fields.html', (req, res) => {
    const fieldsPath = path.join(__dirname, 'dist', 'fields.html');
    if (existsSync(fieldsPath)) {
        res.sendFile(fieldsPath);
    } else {
        res.status(404).send('Página no encontrada: fields.html no existe en el build');
    }
});

app.get('/nbody.html', (req, res) => {
    const nbodyPath = path.join(__dirname, 'dist', 'nbody.html');
    if (existsSync(nbodyPath)) {
        res.sendFile(nbodyPath);
    } else {
        res.status(404).send('Página no encontrada: nbody.html no existe en el build');
    }
});

// Fallback para otras rutas - servir index.html
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// Manejo de errores
app.use((err, req, res, next) => {
    console.error('Error:', err.stack);
    res.status(500).json({
        error: NODE_ENV === 'production' ? 'Something went wrong!' : err.message
    });
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`🚀 Servidor Express corriendo en puerto ${PORT}`);
    console.log(`🌍 Entorno: ${NODE_ENV}`);
    console.log(`📂 Sirviendo archivos desde: ${path.join(__dirname, 'dist')}`);

    if (NODE_ENV === 'development') {
        console.log(`🔗 Servidor disponible en: http://localhost:${PORT}`);
    }
});

export default app;