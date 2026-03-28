import nodemailer from 'nodemailer';
import { config } from '../config';

export function isForgotPasswordMailConfigured() {
  return Boolean(
    config.MAIL_HOST &&
      config.MAIL_PORT &&
      config.MAIL_USER &&
      config.MAIL_PASS &&
      config.MAIL_FROM
  );
}

export async function sendForgotPasswordOtp(email: string, otp: string, expiryMinutes: number) {
  if (!isForgotPasswordMailConfigured()) {
    throw new Error('Forgot password mail is not configured');
  }

  const transporter = nodemailer.createTransport({
    host: config.MAIL_HOST,
    port: config.MAIL_PORT,
    secure: config.MAIL_PORT === 465,
    auth: {
      user: config.MAIL_USER,
      pass: config.MAIL_PASS,
    },
  });

  await transporter.sendMail({
    from: config.MAIL_FROM,
    to: email,
    subject: 'Parakh Password Reset OTP',
    text: `Your Parakh password reset OTP is ${otp}. It expires in ${expiryMinutes} minutes.`,
    html: `<p>Your Parakh password reset OTP is <strong>${otp}</strong>.</p><p>It expires in ${expiryMinutes} minutes.</p>`,
  });
}
