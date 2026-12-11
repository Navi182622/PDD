import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { errorHandler } from './middleware/errorHandler';

dotenv.config();

// Route imports
import authRoutes from './routes/authRoutes';
import transactionRoutes from './routes/transactionRoutes';
import categoryRoutes from './routes/categoryRoutes';
import budgetRoutes from './routes/budgetRoutes';
import profileRoutes from './routes/profileRoutes';
import dashboardRoutes from './routes/dashboardRoutes';
import analyticsRoutes from './routes/analyticsRoutes';
import receiptRoutes from './routes/receiptRoutes';
import aiRoutes from './routes/aiRoutes';
import ocrRoutes from './routes/ocrRoutes';
import voiceRoutes from './routes/voiceRoutes';
import notificationRoutes from './routes/notificationRoutes';
import goalRoutes from './routes/goalRoutes';
import subscriptionRoutes from './routes/subscriptionRoutes';
import healthRoutes from './routes/healthRoutes';
import searchRoutes from './routes/searchRoutes';
import whatifRoutes from './routes/whatifRoutes';

const app = express();
const port = process.env.PORT || 5000;

// Security & Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging
app.use((req: Request, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/api/v1/health', (_req: Request, res: Response) => {
  res.status(200).json({ success: true, status: 'ok', message: 'Smart AI Expense Tracker API is running' });
});

// Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/transactions', transactionRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/budgets', budgetRoutes);
app.use('/api/v1/profile', profileRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1/receipts', receiptRoutes);
app.use('/api/v1/ai', aiRoutes);
app.use('/api/v1/ocr', ocrRoutes);
app.use('/api/v1/voice', voiceRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/goals', goalRoutes);
app.use('/api/v1/subscriptions', subscriptionRoutes);
app.use('/api/v1/financial-health', healthRoutes);
app.use('/api/v1/search', searchRoutes);
app.use('/api/v1/whatif', whatifRoutes);

// Global Error Handler (must be after routes)
app.use(errorHandler);

const host = '0.0.0.0';
app.listen(Number(port), host, () => {
  console.log(`Server is running on http://${host}:${port}`);
  console.log(`Local development: http://localhost:${port}`);
  console.log(`Android Emulator: http://10.0.2.2:${port}`);
  console.log(`Gemini API: ${process.env.GEMINI_API_KEY ? '✓ Configured' : '✗ Not configured (using fallbacks)'}`);
});
