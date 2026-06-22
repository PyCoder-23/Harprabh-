import nodemailer from 'nodemailer';

export async function sendOtpEmail(to, otp) {
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });
  const mailOptions = {
    from: `"HarPrabh Foundation" <${process.env.GMAIL_USER}>`,
    to,
    subject: 'Your HarPrabh Foundation OTP Code',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <style>
            body { margin: 0; padding: 0; background: #f1f5f9; font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; }
            .container { max-width: 480px; margin: 40px auto; background: #ffffff; border-radius: 16px; border: 1px solid rgba(15,23,42,0.08); overflow: hidden; box-shadow: 0 10px 25px -5px rgba(15,23,42,0.05); }
            .header { background: #ffffff; padding: 32px 32px 24px; text-align: center; border-bottom: 1px solid rgba(15,23,42,0.08); }
            .logo-text { font-size: 22px; font-weight: 800; color: #ff4f00; letter-spacing: -0.03em; }
            .subtitle { font-size: 13px; color: #475569; margin-top: 4px; }
            .body { padding: 32px; text-align: center; }
            .otp-label { font-size: 14px; color: #475569; margin-bottom: 16px; }
            .otp-box { display: inline-block; background: #f8fafc; border: 2px solid rgba(255,79,0,0.3); border-radius: 12px; padding: 20px 40px; margin: 8px 0 24px; }
            .otp-code { font-size: 42px; font-weight: 800; letter-spacing: 0.15em; color: #ff4f00; }
            .expiry { font-size: 13px; color: #64748b; margin-top: 16px; }
            .footer { padding: 20px 32px; text-align: center; border-top: 1px solid rgba(15,23,42,0.06); background: #f8fafc; font-size: 12px; color: #94a3b8; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo-text">HarPrabh Foundation</div>
              <div class="subtitle">Academic Management &amp; Assessment Suite</div>
            </div>
            <div class="body">
              <p class="otp-label">Your one-time verification code is:</p>
              <div class="otp-box">
                <div class="otp-code">${otp}</div>
              </div>
              <p class="expiry">This code expires in <strong>10 minutes</strong>.<br/>Do not share it with anyone.</p>
            </div>
            <div class="footer">
              If you did not request this, you can safely ignore this email.
            </div>
          </div>
        </body>
      </html>
    `,
  };

  await transporter.sendMail(mailOptions);
}
