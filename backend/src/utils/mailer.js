import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// load environment variables
dotenv.config();
dotenv.config({ path: path.join(__dirname, '..', '.env') });
dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

const user = process.env.EMAIL_USER;
const pass = process.env.EMAIL_APP_PASSWORD;

// create gmail transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: user,
    pass: pass
  }
});

// send email helper
export async function sendEmail(to, subject, body) {
  if (!user || !pass) {
    throw new Error('Email credentials not found in .env');
  }

  const mailOptions = {
    from: `"SmartHR Recruiter" <${user}>`,
    to: to,
    subject: subject,
    text: body
  };

  const info = await transporter.sendMail(mailOptions);
  return info;
}
