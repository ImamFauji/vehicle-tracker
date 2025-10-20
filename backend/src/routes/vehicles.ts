import express from 'express';
import { z } from 'zod';
import { pool } from '../database/db';
import { AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = express.Router();

const getVehiclesSchema = z.object({
  query: z.object({
    page: z.string().optional().transform(val => val ? parseInt(val) : 1),
    limit: z.string().optional().transform(val => val ? parseInt(val) : 10),
  }),
});

const getVehicleStatusSchema = z.object({
  params: z.object({
    id: z.string().transform(val => parseInt(val)),
  }),
  query: z.object({
    date: z.string().optional(),
  }),
});

// Get all vehicles with pagination
router.get('/', validate(getVehiclesSchema), async (req: AuthRequest, res): Promise<void> => {
  let client;
  try {
    const { page = 1, limit = 10 } = req.query as any;
    const offset = (page - 1) * limit;

    client = await pool.connect();

    const result = await client.query(
      `SELECT * FROM vehicles 
       ORDER BY created_at DESC 
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const countResult = await client.query('SELECT COUNT(*) FROM vehicles');
    const total = parseInt(countResult.rows[0].count);

    res.json({
      vehicles: result.rows,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        pages: Math.ceil(total / parseInt(limit as string))
      }
    });
  } catch (error) {
    console.error('Get vehicles error:', error);
    res.status(500).json({ message: 'Server error' });
  } finally {
    if (client) {
      client.release();
    }
  }
});

// Get vehicle status by date
router.get('/:id/status', validate(getVehicleStatusSchema), async (req: AuthRequest, res): Promise<void> => {
  let client;
  try {
    const { id } = req.params;
    const { date } = req.query;

    const queryDate = date ? new Date(date as string) : new Date();
    const startOfDay = new Date(queryDate.setHours(0, 0, 0, 0));
    const endOfDay = new Date(queryDate.setHours(23, 59, 59, 999));

    client = await pool.connect();

    const result = await client.query(
      `SELECT * FROM vehicle_status_history 
       WHERE vehicle_id = $1 AND timestamp BETWEEN $2 AND $3 
       ORDER BY timestamp DESC`,
      [id, startOfDay, endOfDay]
    );

    res.json({
      vehicleId: id,
      date: queryDate.toISOString().split('T')[0],
      statusHistory: result.rows
    });
  } catch (error) {
    console.error('Get vehicle status error:', error);
    res.status(500).json({ message: 'Server error' });
  } finally {
    if (client) {
      client.release();
    }
  }
});

export default router;