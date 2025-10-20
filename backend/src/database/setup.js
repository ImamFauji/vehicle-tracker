const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'vehicle_tracker',
  password: process.env.DB_PASSWORD || 'password',
  port: parseInt(process.env.DB_PORT || '5432'),
});

async function setupDatabase() {
  try {
    console.log('Starting database setup...');

    // Users table
    await pool.query(`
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
    console.log('✓ Users table created');

    // Vehicles table
    await pool.query(`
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
    console.log('✓ Vehicles table created');

    // Vehicle status history table
    await pool.query(`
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
    console.log('✓ Vehicle status history table created');

    // Create demo user
    const hashedPassword = await bcrypt.hash('password123', 10);
    await pool.query(
      'INSERT INTO users (email, password, name, role) VALUES ($1, $2, $3, $4) ON CONFLICT (email) DO NOTHING',
      ['demo@example.com', hashedPassword, 'Demo User', 'user']
    );
    console.log('✓ Demo user created');

    // Create vehicles
    const vehicles = [
      { license_plate: 'B1234ABC', brand: 'Toyota', model: 'Avanza', year: 2022 },
      { license_plate: 'B5678DEF', brand: 'Honda', model: 'CR-V', year: 2021 },
      { license_plate: 'B9012GHI', brand: 'Mitsubishi', model: 'Pajero', year: 2020 },
      { license_plate: 'B3456JKL', brand: 'Suzuki', model: 'Ertiga', year: 2023 },
      { license_plate: 'B7890MNO', brand: 'Nissan', model: 'X-Trail', year: 2021 },
    ];

    for (const vehicle of vehicles) {
      await pool.query(
        'INSERT INTO vehicles (license_plate, brand, model, year) VALUES ($1, $2, $3, $4) ON CONFLICT (license_plate) DO NOTHING',
        [vehicle.license_plate, vehicle.brand, vehicle.model, vehicle.year]
      );
    }
    console.log('✓ Vehicles created');

    // Create status history
    const statuses = ['trip', 'idle', 'stopped'];
    const vehicleIds = [1, 2, 3, 4, 5];

    for (let i = 0; i < 50; i++) {
      const vehicleId = vehicleIds[Math.floor(Math.random() * vehicleIds.length)];
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const timestamp = new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000);

      await pool.query(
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
    console.log('✓ Vehicle status history created');

    console.log('🎉 Database setup completed successfully');
  } catch (error) {
    console.error('❌ Database setup failed:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Run if this file is executed directly
if (require.main === module) {
  setupDatabase().catch(console.error);
}

module.exports = { setupDatabase };