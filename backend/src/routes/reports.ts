import express from 'express';
import * as XLSX from 'xlsx';
import { pool } from '../database/db';
import { AuthRequest } from '../middleware/auth';

const router = express.Router();

router.get('/vehicles', async (req: AuthRequest, res): Promise<void> => {
  try {
    const { startDate, endDate } = req.query;

    const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate as string) : new Date();

    const result = await pool.query(
      `SELECT 
        v.license_plate,
        v.brand,
        v.model,
        vsh.status,
        vsh.timestamp,
        vsh.latitude,
        vsh.longitude
       FROM vehicle_status_history vsh
       JOIN vehicles v ON vsh.vehicle_id = v.id
       WHERE vsh.timestamp BETWEEN $1 AND $2
       ORDER BY vsh.timestamp DESC`,
      [start, end]
    );

    // Create workbook
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(result.rows);

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Vehicle Report');

    // Generate buffer
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=vehicle-report.xlsx');
    res.send(buffer);
  } catch (error) {
    console.error('Generate report error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;