import nodemailer, { Transporter } from 'nodemailer';

function createTransport(): Transporter {
  if (process.env.NODE_ENV === 'test') {
    return nodemailer.createTransport({ jsonTransport: true });
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

export class EmailService {
  private transporter: Transporter;

  constructor() {
    this.transporter = createTransport();
  }

  async sendRegistrationPendingToAdmin(fepName: string, fepEmail: string): Promise<void> {
    await this.transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: process.env.ADMIN_EMAIL,
      subject: 'New FEP Registration Pending Approval',
      text: `A new Field Enrollment Personnel has registered and is awaiting approval.\n\nName: ${fepName}\nEmail: ${fepEmail}\n\nPlease log in to the admin portal to review and approve this account.`,
      html: `<p>A new Field Enrollment Personnel has registered and is awaiting approval.</p><p><strong>Name:</strong> ${fepName}<br><strong>Email:</strong> ${fepEmail}</p><p>Please log in to the admin portal to review and approve this account.</p>`,
    });
  }

  async sendAccountApprovedToFep(fepEmail: string, fepName: string): Promise<void> {
    await this.transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: fepEmail,
      subject: 'Your NIMC Account Has Been Approved',
      text: `Dear ${fepName},\n\nYour NIMC Ward Enrollment Portal account has been approved. You can now log in and begin submitting enrollment data.\n\nThank you.`,
      html: `<p>Dear ${fepName},</p><p>Your NIMC Ward Enrollment Portal account has been approved. You can now log in and begin submitting enrollment data.</p><p>Thank you.</p>`,
    });
  }
}

export const emailService = new EmailService();
