import express from 'express';
import db from '../db.ts';
import jwt from 'jsonwebtoken';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'studyzen-secret-key';

// Optional authenticity check - if they are signed in, associate their user ID!
const tryAuthenticate = (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (token) {
    try {
      const decoded: any = jwt.verify(token, JWT_SECRET);
      req.userId = decoded.userId;
    } catch (e) {
      // Ignore invalid tokens for feedback; submit as guest
    }
  }
  next();
};

// POST submit feedback
router.post('/submit', tryAuthenticate, (req: any, res) => {
  const { name, email, category, rating, comment } = req.body;
  
  if (!category || !rating || !comment) {
    return res.status(400).json({ error: 'Please provide feedback category, star rating, and text comments.' });
  }

  try {
    const stmt = db.prepare(`
      INSERT INTO feedbacks (user_id, name, email, category, rating, comment)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(req.userId || null, name || null, email || null, category, parseInt(rating, 10), comment);

    // If signed-in user, award them +30 Zen Points for contributing feedback!
    let rewardedPoints = false;
    if (req.userId) {
      const statsStmt = db.prepare(`
        INSERT INTO user_stats (user_id, zen_points, streak_days)
        VALUES (?, 30, 0)
        ON CONFLICT(user_id) DO UPDATE SET zen_points = COALESCE(zen_points, 0) + 30
      `);
      statsStmt.run(req.userId);
      rewardedPoints = true;

      // Log in admin audit trail
      try {
        const user = db.prepare('SELECT email, name FROM users WHERE id = ?').get(req.userId) as any;
        const details = user ? `${user.name} (${user.email}) submitted ${category} feedback.` : `User ID ${req.userId} submitted feedback.`;
        db.prepare('INSERT INTO admin_logs (action, details) VALUES (?, ?)').run(
          'SUBMIT_FEEDBACK',
          `Earned +30 XP bonus. Details: ${details}`
        );
      } catch (logErr) {
        console.error('Failed to log feedback points to admin trail:', logErr);
      }
    }

    res.json({ 
      success: true, 
      message: 'Thank you! Your feedback has been safely submitted.',
      rewardedPoints 
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to submit feedback: ' + error.message });
  }
});

export default router;
