import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import fs from 'fs';
import authRoutes from './routes/auth.routes.js';
import passport from 'passport';
import productRoutes from './routes/product.routes.js';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { config } from './config/config.js';
import cookieParser from 'cookie-parser';
import path from 'path';
import cartRoutes from './routes/cart.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import { handleWebhook } from './controllers/payment.controller.js';
import chatRoutes from './routes/chat.routes.js';
import sitemapRoutes from './routes/sitemap.routes.js';
import helmet from 'helmet';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { generalLimiter } from './middleware/rateLimit.js';
import integrationRoutes, { integrationAdminRoutes } from './routes/integration.routes.js';
import oauthRoutes from './routes/oauth.routes.js';

const app = express();
app.set('trust proxy', 1);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const staticDir = fs.existsSync(path.resolve(__dirname, '../public'))
    ? path.resolve(__dirname, '../public')
    : path.resolve(__dirname, '../dist');

const allowedOrigins = new Set([
    config.FRONTEND_URL,
    ...(config.NODE_ENV === 'production' ? [] : ['http://localhost:5173', 'http://127.0.0.1:5173']),
]);

// CORS only guards the API. Requests from the site's own address are always allowed, so
// the app keeps working when it is opened on another host name (e.g. the onrender.com URL
// and a custom domain), and the static files are never blocked.
const corsForApi = cors((req, callback) => {
    const origin = req.get('origin');
    const ownOrigin = `${req.protocol}://${req.get('host')}`;
    if (!origin || origin === ownOrigin || allowedOrigins.has(origin)) {
        return callback(null, {
            origin: true,
            methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
            credentials: true,
            allowedHeaders: ["Content-Type", "Authorization", "Idempotency-Key"],
            maxAge: 86400,
        });
    }

    const corsError = new Error('Origin is not allowed by CORS');
    corsError.status = 403;
    return callback(corsError);
});
app.use('/api', corsForApi);

app.use(morgan('combined'));
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", 'https://js.stripe.com'],
            scriptSrcElem: ["'self'", 'https://js.stripe.com'],
            styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
            imgSrc: ["'self'", 'data:', 'https://images.unsplash.com', 'https://ik.imagekit.io'],
            connectSrc: ["'self'", 'https://api.stripe.com', 'https://js.stripe.com'],
            frameSrc: ["'self'", 'https://js.stripe.com', 'https://hooks.stripe.com'],
            fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
            objectSrc: ["'none'"],
            baseUri: ["'self'"],
        },
    },
    crossOriginEmbedderPolicy: false,
}));

// Stripe webhook needs the raw request body to verify the signature.
// This route MUST be registered before express.json() parses the body.
app.use('/api/payments/webhook', express.raw({ type: 'application/json', limit: '1mb' }), handleWebhook);

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use(cookieParser());
app.use(passport.initialize());
passport.use(new GoogleStrategy({
    clientID: config.GOOGLE_CLIENT_ID,
    clientSecret: config.GOOGLE_CLIENT_SECRET,
    callbackURL: config.GOOGLE_CALLBACK_URL
}, (accessToken, refreshToken, profile, done) => {
    return done(null, profile);
}));
app.use(express.static(staticDir, {
    maxAge: '1y',
    immutable: true,
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
        } else if (filePath.includes('assets')) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
    },
}));

app.use(generalLimiter);

app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/integrations/oauth', oauthRoutes);
app.use('/api/integrations/v1', integrationRoutes);
app.use('/api/integrations/admin', integrationAdminRoutes);
app.use(sitemapRoutes);

app.get('{*splat}', (req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    res.sendFile(path.resolve(staticDir, 'index.html'));
});

app.use((err, _req, res, _next) => {
    if (err instanceof multer.MulterError) {
        return res.status(400).json({ message: err.message });
    }
    if (err?.status === 403) {
        return res.status(403).json({ message: 'Forbidden' });
    }
    if (err?.type === 'entity.parse.failed' || err?.type === 'entity.too.large') {
        return res.status(err.status || 400).json({ message: 'Invalid request body' });
    }
    console.error('Unhandled error:', err.message);
    res.status(500).json({ message: 'Internal server error' });
});

export default app;
