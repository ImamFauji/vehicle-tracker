import { Pool } from 'pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

// Main database pool for application use
export const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'vehicle_tracker',
  password: process.env.DB_PASSWORD || 'password',
  port: parseInt(process.env.DB_PORT || '5432'),
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Test connection
pool.on('connect', () => {
  console.log('Connected to PostgreSQL database');
});

pool.on('error', (err: Error) => {
  console.error('Database connection error:', err);
});

// Function to check if pool is connected
export const checkDatabaseConnection = async (): Promise<boolean> => {
  try {
    const client = await pool.connect();
    client.release();
    return true;
  } catch (error) {
    console.error('Database connection check failed:', error);
    return false;
  }
};

// Database setup function
export const setupDatabase = async (): Promise<void> => {
  let client;
  try {
    console.log('Starting database setup...');
    
    client = await pool.connect();

    // Check if tables already exist to avoid duplicates
    const tablesCheck = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      AND table_name IN ('users', 'vehicles', 'vehicle_status_history')
    `);

    if (tablesCheck.rows.length === 3) {
      console.log('✅ Database tables already exist, skipping setup');
      return;
    }

    // Users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'user',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ Users table created/verified');

    // Vehicles table
    await client.query(`
      CREATE TABLE IF NOT EXISTS vehicles (
        id SERIAL PRIMARY KEY,
        license_plate VARCHAR(20) UNIQUE NOT NULL,
        brand VARCHAR(100) NOT NULL,
        model VARCHAR(100) NOT NULL,
        year INTEGER NOT NULL,
        status VARCHAR(50) DEFAULT 'idle',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ Vehicles table created/verified');

    // Vehicle status history table
    await client.query(`
      CREATE TABLE IF NOT EXISTS vehicle_status_history (
        id SERIAL PRIMARY KEY,
        vehicle_id INTEGER REFERENCES vehicles(id),
        status VARCHAR(50) NOT NULL,
        latitude DECIMAL(10, 8),
        longitude DECIMAL(11, 8),
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ Vehicle status history table created/verified');

    // Create demo user (only if doesn't exist)
    const userCheck = await client.query('SELECT id FROM users WHERE email = $1', ['demo@example.com']);
    if (userCheck.rows.length === 0) {
      const hashedPassword = await bcrypt.hash('password123', 10);
      await client.query(
        'INSERT INTO users (email, password, name, role) VALUES ($1, $2, $3, $4)',
        ['demo@example.com', hashedPassword, 'Demo User', 'user']
      );
      console.log('✓ Demo user created');
    } else {
      console.log('✓ Demo user already exists');
    }

    // Create vehicles (only if don't exist)
    const vehicles = [
      { license_plate: 'B1234ABC', brand: 'Toyota', model: 'Avanza', year: 2022 },
      { license_plate: 'B5678DEF', brand: 'Honda', model: 'CR-V', year: 2021 },
      { license_plate: 'B9012GHI', brand: 'Mitsubishi', model: 'Pajero', year: 2020 },
      { license_plate: 'B3456JKL', brand: 'Suzuki', model: 'Ertiga', year: 2023 },
      { license_plate: 'B7890MNO', brand: 'Nissan', model: 'X-Trail', year: 2021 },
    ];

    for (const vehicle of vehicles) {
      const vehicleCheck = await client.query('SELECT id FROM vehicles WHERE license_plate = $1', [vehicle.license_plate]);
      if (vehicleCheck.rows.length === 0) {
        await client.query(
          'INSERT INTO vehicles (license_plate, brand, model, year) VALUES ($1, $2, $3, $4)',
          [vehicle.license_plate, vehicle.brand, vehicle.model, vehicle.year]
        );
      }
    }
    console.log('✓ Vehicles verified');

    // Create sample status history (only if empty)
    const historyCheck = await client.query('SELECT COUNT(*) as count FROM vehicle_status_history');
    if (parseInt(historyCheck.rows[0].count) === 0) {
      const statuses = ['trip', 'idle', 'stopped'];
      const vehicleIds = [1, 2, 3, 4, 5];

      for (let i = 0; i < 30; i++) {
        const vehicleId = vehicleIds[Math.floor(Math.random() * vehicleIds.length)];
        const status = statuses[Math.floor(Math.random() * statuses.length)];
        const timestamp = new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000); // Last 7 days

        await client.query(
          'INSERT INTO vehicle_status_history (vehicle_id, status, latitude, longitude, timestamp) VALUES ($1, $2, $3, $4, $5)',
          [
            vehicleId,
            status,
            -6.2 + Math.random() * 0.4,
            106.8 + Math.random() * 0.4,
            timestamp
          ]
        );
      }
      console.log('✓ Sample vehicle status history created');
    } else {
      console.log('✓ Vehicle status history already exists');
    }

    console.log('🎉 Database setup completed successfully');
  } catch (error) {
    console.error('❌ Database setup failed:', error);
    // Don't throw error to prevent app from crashing
  } finally {
    if (client) {
      client.release();
    }
  }
};