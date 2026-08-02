const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST,
  port: parseInt(process.env.MAIL_PORT, 10) || 587,
  secure: process.env.MAIL_SECURE === 'true',
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
});

transporter.verify((error, success) => {
  if (error) {
    console.error('[Mailer] SMTP configuration verification failed:', error.message || error);
  } else {
    console.log('[Mailer] SMTP transporter is ready to send messages.');
  }
});

async function sendPasswordChangeEmail(to, changeLink) {
  const mailOptions = {
    from: process.env.MAIL_FROM || 'no-reply@sia2-login.local',
    to,
    subject: 'Password Change Request - SIA2 Login Module',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="color: #9B1B30;">Password Change</h2>
        <p>You requested to change the password for your SIA2 Login Module account.</p>
        <p>
          <a href="${changeLink}"
             style="display:inline-block;padding:12px 24px;background:#9B1B30;color:#fff;
                    text-decoration:none;border-radius:8px;">
            Change Password
          </a>
        </p>
        <p>This link expires in 1 hour. If you did not request this, please ignore this email.</p>
        <hr style="border:none;border-top:1px solid #eee;" />
        <p style="color:#888;font-size:12px;">SIA2 Login Module &mdash; Academic Activity</p>
      </div>
    `,
  };

  const info = await transporter.sendMail(mailOptions);
  console.log('[Mailer] Password change email sent:', info.messageId);
}

module.exports = { sendPasswordChangeEmail };
