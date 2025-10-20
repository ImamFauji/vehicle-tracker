import { pool } from './db';
import bcrypt from 'bcryptjs';

const seed = async () => {
  try {
    console.log('Starting database seeding...');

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

    for (let i = 0; i < 100; i++) {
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

    console.log('🎉 Seed data created successfully');
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
};

seed();