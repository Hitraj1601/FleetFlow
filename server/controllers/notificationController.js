import { v4 as uuidv4 } from 'uuid';
import { query } from '../config/postgres.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendEmail } from '../utils/mailer.js';

export const sendNotificationEmail = asyncHandler(async (req, res) => {
  const { to, subject, text, html, user_id } = req.body;

  if (!to || !subject || (!text && !html)) {
    res.status(400);
    throw new Error('to, subject, and text or html are required');
  }

  const result = await sendEmail({ to, subject, text, html });

  const id = uuidv4();
  await query(
    `INSERT INTO notifications (id, user_id, title, message, type, mail_sent, sent_at, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [id, user_id || req.user?.id || null, subject, text || html, 'EMAIL', true, new Date(), new Date()]
  );

  res.json({
    success: true,
    message: 'Email notification processed successfully',
    result
  });
});
