import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';

import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import vehicleRoutes from './routes/vehicles';
import reportRoutes from './routes/reports';
import { errorHandler } from './middleware/errorHandler';
import { authenticateToken } from './middleware/auth';
import { pool, setupDatabase, checkDatabaseConnection } from './database/db';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// CORS configuration
const corsOptions = {
  origin: ['http://localhost:3000', 'http://frontend:80'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
};

// Middleware
app.use(helmet());
app.use(cors(corsOptions));
app.use(morgan('combined'));
app.use(express.json());

// Initialize database
const initializeDatabase = async (): Promise<void> => {
  try {
    console.log('🔄 Initializing database...');
    
    // Check if database is connected
    const isConnected = await checkDatabaseConnection();
    if (!isConnected) {
      console.log('❌ Database connection failed');
      return;
    }
    
    // Setup database tables and data
    await setupDatabase();
    console.log('✅ Database initialization completed');
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
  }
};

// Initialize database on startup
initializeDatabase();

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', authenticateToken, userRoutes);
app.use('/api/vehicles', authenticateToken, vehicleRoutes);
app.use('/api/reports', authenticateToken, reportRoutes);

// Health check with database status
app.get('/health', async (req, res): Promise<void> => {
  try {
    const dbStatus = await checkDatabaseConnection();
    res.status(200).json({ 
      status: 'OK', 
      timestamp: new Date().toISOString(),
      service: 'vehicle-tracker-backend',
      database: dbStatus ? 'connected' : 'disconnected'
    });
  } catch (error) {
    res.status(500).json({ 
      status: 'ERROR', 
      timestamp: new Date().toISOString(),
      service: 'vehicle-tracker-backend',
      database: 'error'
    });
  }
});

// Error handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📚 API available at http://localhost:${PORT}/api`);
  console.log(`🔑 Demo credentials: demo@example.com / password123`);
});

export default app;