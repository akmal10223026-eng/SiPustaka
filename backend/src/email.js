'use strict';
// Pengiriman email tanpa dependensi npm: Resend API bila RESEND_API_KEY +
// EMAIL_FROM diisi. Tanpa konfigurasi, pemanggil menampilkan tautan pratinjau
// hanya di luar production.
async function sendEmail({ to, subject, text, html }) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return { sent: false, configured: false };
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], subject, text, html }),
  });
  if (!response.ok) throw new Error(`Pengiriman email gagal (${response.status})`);
  return { sent: true, configured: true };
}
const emailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
module.exports = { sendEmail, emailConfigured };
