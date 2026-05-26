import express from 'express';
import db from '../db.ts';
import jwt from 'jsonwebtoken';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'studyzen-secret-key';

// Helper to write to admin audit trail logs
const logAdminAction = (action: string, details: string) => {
  try {
    const stmt = db.prepare('INSERT INTO admin_logs (action, details) VALUES (?, ?)');
    stmt.run(action, details);
  } catch (error) {
    console.error('Failed to log admin action:', error);
  }
};

// Middleware to authenticate admin
// To make it easy to use but secure, we allow authorization via the regular JWT token
// No strict is_admin column is in the database, so we allow access for anyone who logs in but
// we look up or allow entering a password/key in the FE, or check we can offer a passkey verification.
// For the API endpoints, we can optionally require an admin password header 'x-admin-key' 
// matching '2122005' to ensure secure server-side verification!
const verifyAdmin = (req: any, res: any, next: any) => {
  const adminKey = req.headers['x-admin-key'];
  if (adminKey !== '2122005') {
    return res.status(403).json({ error: 'Forbidden: Invalid Admin Pass-Key' });
  }
  next();
};

// GET overview stats
router.get('/stats', verifyAdmin, (req, res) => {
  try {
    const totalUsers = db.prepare('SELECT COUNT(*) as count FROM users').get() as any;
    const totalPosts = db.prepare('SELECT COUNT(*) as count FROM forum_posts').get() as any;
    const totalReplies = db.prepare('SELECT COUNT(*) as count FROM forum_replies').get() as any;
    const totalEmotions = db.prepare('SELECT COUNT(*) as count FROM emotion_logs').get() as any;
    const totalRewards = db.prepare('SELECT COUNT(*) as count FROM rewards').get() as any;
    const totalMoods = db.prepare('SELECT COUNT(*) as count FROM moods').get() as any;

    const moodBreakdown = db.prepare(`
      SELECT mood, COUNT(*) as count 
      FROM moods 
      GROUP BY mood 
      ORDER BY count DESC
    `).all();

    const averages = db.prepare(`
      SELECT 
        AVG(zen_points) as avg_points, 
        AVG(streak_days) as avg_streak 
      FROM user_stats
    `).get() as any;

    const usersList = db.prepare(`
      SELECT u.id, u.email, u.name, u.created_at, 
             COALESCE(us.zen_points, 0) as zen_points, 
             COALESCE(us.streak_days, 0) as streak_days,
             us.last_activity_date
      FROM users u
      LEFT JOIN user_stats us ON u.id = us.user_id
      ORDER BY u.created_at DESC
    `).all();

    const logs = db.prepare('SELECT * FROM admin_logs ORDER BY created_at DESC LIMIT 100').all();

    const feedbacksList = db.prepare(`
      SELECT f.id, f.user_id, f.name, f.email, f.category, f.rating, f.comment, f.created_at,
             u.name as user_name, u.email as user_email
      FROM feedbacks f
      LEFT JOIN users u ON f.user_id = u.id
      ORDER BY f.created_at DESC
    `).all();

    // 30-day Daily Active Users query from all interaction touchpoints to guarantee architectural honesty
    const activeUsersByDay = db.prepare(`
      SELECT activity_date, COUNT(DISTINCT user_id) as active_users
      FROM (
        SELECT DATE(created_at) as activity_date, user_id FROM moods WHERE created_at IS NOT NULL
        UNION ALL
        SELECT DATE(created_at) as activity_date, user_id FROM study_plans WHERE created_at IS NOT NULL
        UNION ALL
        SELECT DATE(created_at) as activity_date, user_id FROM forum_posts WHERE created_at IS NOT NULL
        UNION ALL
        SELECT DATE(created_at) as activity_date, user_id FROM emotion_logs WHERE created_at IS NOT NULL
        UNION ALL
        SELECT DATE(created_at) as activity_date, user_id FROM rewards WHERE created_at IS NOT NULL
        UNION ALL
        SELECT DATE(created_at) as activity_date, user_id FROM forum_likes WHERE created_at IS NOT NULL
        UNION ALL
        SELECT DATE(created_at) as activity_date, user_id FROM forum_replies WHERE created_at IS NOT NULL
        UNION ALL
        SELECT DATE(created_at) as activity_date, id as user_id FROM users WHERE created_at IS NOT NULL
      )
      WHERE activity_date >= DATE('now', '-30 days')
      GROUP BY activity_date
      ORDER BY activity_date ASC
    `).all() as { activity_date: string; active_users: number }[];

    const activeUsersMap: Record<string, number> = {};
    activeUsersByDay.forEach(row => {
      if (row.activity_date) {
        activeUsersMap[row.activity_date] = row.active_users;
      }
    });

    const dailyActiveUsers = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const formattedDate = `${year}-${month}-${day}`;

      dailyActiveUsers.push({
        date: formattedDate,
        users: activeUsersMap[formattedDate] || 0
      });
    }

    res.json({
      summary: {
        totalUsers: totalUsers?.count || 0,
        totalPosts: totalPosts?.count || 0,
        totalReplies: totalReplies?.count || 0,
        totalEmotions: totalEmotions?.count || 0,
        totalRewards: totalRewards?.count || 0,
        totalMoods: totalMoods?.count || 0,
        avgPoints: Math.round((averages?.avg_points || 0) * 10) / 10,
        avgStreak: Math.round((averages?.avg_streak || 0) * 10) / 10,
      },
      moodBreakdown,
      dailyActiveUsers,
      users: usersList,
      feedbacks: feedbacksList,
      logs
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to fetch admin stats: ' + error.message });
  }
});

// GET all forum posts with absolute user details (unmasked anonymous posts) for safety/moderation
router.get('/forum/posts', verifyAdmin, (req, res) => {
  try {
    const posts = db.prepare(`
      SELECT 
        fp.id, 
        fp.content, 
        fp.is_anonymous, 
        fp.created_at,
        u.name as author_name,
        u.email as author_email,
        u.id as author_id,
        (SELECT COUNT(*) FROM forum_likes WHERE post_id = fp.id) as likes_count,
        (SELECT COUNT(*) FROM forum_replies WHERE post_id = fp.id) as replies_count
      FROM forum_posts fp
      JOIN users u ON fp.user_id = u.id
      ORDER BY fp.created_at DESC
    `).all();
    res.json(posts);
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to fetch posts: ' + error.message });
  }
});

// GET all replies
router.get('/forum/replies', verifyAdmin, (req, res) => {
  try {
    const replies = db.prepare(`
      SELECT 
        fr.id, 
        fr.post_id,
        fr.content, 
        fr.is_anonymous, 
        fr.created_at,
        u.name as author_name,
        u.email as author_email,
        u.id as author_id,
        fp.content as parent_post_content
      FROM forum_replies fr
      JOIN users u ON fr.user_id = u.id
      JOIN forum_posts fp ON fr.post_id = fp.id
      ORDER BY fr.created_at DESC
    `).all();
    res.json(replies);
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to fetch replies: ' + error.message });
  }
});

// POST reset user stats
router.post('/users/:id/reset', verifyAdmin, (req, res) => {
  const { id } = req.params;
  try {
    const user = db.prepare('SELECT email, name FROM users WHERE id = ?').get(id) as any;
    const userStr = user ? `${user.name} (${user.email})` : `ID ${id}`;

    const stmt = db.prepare(`
      INSERT INTO user_stats (user_id, zen_points, streak_days) 
      VALUES (?, 0, 0)
      ON CONFLICT(user_id) DO UPDATE SET zen_points = 0, streak_days = 0
    `);
    stmt.run(id);

    logAdminAction('RESET_USER_STATS', `Cleared stats & streak count for student: ${userStr}`);

    res.json({ success: true, message: 'User stats reset successfully' });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to reset user stats: ' + error.message });
  }
});

// POST add Zen points to a user
router.post('/users/:id/add-points', verifyAdmin, (req, res) => {
  const { id } = req.params;
  const { points } = req.body;
  const pts = parseInt(points, 10) || 0;

  try {
    const user = db.prepare('SELECT email, name FROM users WHERE id = ?').get(id) as any;
    const userStr = user ? `${user.name} (${user.email})` : `ID ${id}`;

    const stmt = db.prepare(`
      INSERT INTO user_stats (user_id, zen_points, streak_days) 
      VALUES (?, ?, 0)
      ON CONFLICT(user_id) DO UPDATE SET zen_points = COALESCE(zen_points, 0) + ?
    `);
    stmt.run(id, pts, pts);

    logAdminAction('ADD_BONUS_POINTS', `Credited +${pts} Zen points bonus to student: ${userStr}`);

    res.json({ success: true, message: `Successfully added ${pts} Zen points!` });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to add points: ' + error.message });
  }
});

// DELETE clean up whole user cascade
router.delete('/users/:id', verifyAdmin, (req, res) => {
  const { id } = req.params;
  try {
    const user = db.prepare('SELECT email, name FROM users WHERE id = ?').get(id) as any;
    const userStr = user ? `${user.name} (${user.email})` : `ID ${id}`;

    // Collect all posts by user to delete related replies/likes
    const userPosts = db.prepare('SELECT id FROM forum_posts WHERE user_id = ?').all(id) as any[];
    const postIds = userPosts.map(p => p.id);

    // Delete in sequence to avoid foreign key violations and keep db clean
    const runTransaction = db.transaction(() => {
      // 1. Delete likes and replies on the deleted user's posts
      if (postIds.length > 0) {
        const placeholders = postIds.map(() => '?').join(',');
        db.prepare(`DELETE FROM forum_likes WHERE post_id IN (${placeholders})`).run(...postIds);
        db.prepare(`DELETE FROM forum_replies WHERE post_id IN (${placeholders})`).run(...postIds);
      }

      // 2. Delete likes and replies made by this user
      db.prepare('DELETE FROM forum_likes WHERE user_id = ?').run(id);
      db.prepare('DELETE FROM forum_replies WHERE user_id = ?').run(id);

      // 3. Delete posts by user
      db.prepare('DELETE FROM forum_posts WHERE user_id = ?').run(id);

      // 4. Delete rest of user profile relations
      db.prepare('DELETE FROM moods WHERE user_id = ?').run(id);
      db.prepare('DELETE FROM study_plans WHERE user_id = ?').run(id);
      db.prepare('DELETE FROM emotion_logs WHERE user_id = ?').run(id);
      db.prepare('DELETE FROM user_stats WHERE user_id = ?').run(id);
      db.prepare('DELETE FROM rewards WHERE user_id = ?').run(id);

      // 5. Finally, delete user
      db.prepare('DELETE FROM users WHERE id = ?').run(id);
    });

    runTransaction();

    logAdminAction('DELETE_USER', `Permanently deleted user profile: ${userStr} and cascaded all relational records.`);

    res.json({ success: true, message: 'User and all associated data deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to delete user: ' + error.message });
  }
});

// DELETE forum post
router.delete('/forum/posts/:id', verifyAdmin, (req, res) => {
  const { id } = req.params;
  try {
    const post = db.prepare('SELECT fp.content, u.name, u.email FROM forum_posts fp JOIN users u ON fp.user_id = u.id WHERE fp.id = ?').get(id) as any;
    const postDetails = post ? `Author: ${post.name} (${post.email}) - Content: "${post.content.substring(0, 60)}..."` : `ID ${id}`;

    const runTransaction = db.transaction(() => {
      db.prepare('DELETE FROM forum_likes WHERE post_id = ?').run(id);
      db.prepare('DELETE FROM forum_replies WHERE post_id = ?').run(id);
      db.prepare('DELETE FROM forum_posts WHERE id = ?').run(id);
    });
    runTransaction();

    logAdminAction('DELETE_POST', `Purged forum thread - ${postDetails}`);

    res.json({ success: true, message: 'Post and replies deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to delete post: ' + error.message });
  }
});

// DELETE forum reply
router.delete('/forum/replies/:id', verifyAdmin, (req, res) => {
  const { id } = req.params;
  try {
    const reply = db.prepare('SELECT fr.content, u.name, u.email FROM forum_replies fr JOIN users u ON fr.user_id = u.id WHERE fr.id = ?').get(id) as any;
    const replyDetails = reply ? `Author: ${reply.name} (${reply.email}) - Content: "${reply.content.substring(0, 60)}..."` : `ID ${id}`;

    db.prepare('DELETE FROM forum_replies WHERE id = ?').run(id);

    logAdminAction('DELETE_REPLY', `Removed reply on forum - ${replyDetails}`);

    res.json({ success: true, message: 'Reply deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to delete reply: ' + error.message });
  }
});

// DELETE feedback log
router.delete('/feedbacks/:id', verifyAdmin, (req, res) => {
  const { id } = req.params;
  try {
    const feedback = db.prepare('SELECT category, rating, comment FROM feedbacks WHERE id = ?').get(id) as any;
    const details = feedback ? `Category: ${feedback.category} (Rating: ${feedback.rating}/5) - Comment: "${feedback.comment.substring(0, 50)}..."` : `ID ${id}`;

    db.prepare('DELETE FROM feedbacks WHERE id = ?').run(id);

    logAdminAction('DELETE_FEEDBACK', `Deleted feedback entry: ${details}`);

    res.json({ success: true, message: 'Feedback entry deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to delete feedback: ' + error.message });
  }
});

export default router;
