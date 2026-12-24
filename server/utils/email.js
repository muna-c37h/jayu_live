import nodemailer from 'nodemailer';

export const sendEmail = async ({ to, subject, html, text }) => {
  try {
    // If SMTP host is configured, send via nodemailer
    if (process.env.SMTP_HOST && process.env.SMTP_USER) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      const info = await transporter.sendMail({
        from: `"${process.env.FROM_NAME || 'Sierra Rose VIP'}" <${process.env.FROM_EMAIL || 'support@wildrose.com'}>`,
        to,
        subject,
        text,
        html,
      });

      console.log(`[Email] Sent successfully to ${to}. MessageId: ${info.messageId}`);
      return { success: true, messageId: info.messageId };
    } else {
      // Mock logger in development / demo mode
      console.log('----------------------------------------------------');
      console.log(`[Email Mock Service] Simulated Email Delivery:`);
      console.log(`To: ${to}`);
      console.log(`Subject: ${subject}`);
      console.log(`Snippet: ${text ? text.substring(0, 150) : 'HTML Template Content'}`);
      console.log('----------------------------------------------------');
      return { success: true, simulated: true };
    }
  } catch (error) {
    console.error(`[Email Error] Failed to send email to ${to}:`, error.message);
    return { success: false, error: error.message };
  }
};

export const getBookingConfirmationEmail = (booking, customerName) => {
  return {
    subject: `Booking Confirmed: Private Call with Sierra Rose (${booking.bookingId})`,
    html: `
      <div style="font-family: Arial, sans-serif; background-color: #211C1A; color: #F2E4DC; padding: 24px; border-radius: 8px;">
        <h2 style="color: #D5B99A; border-bottom: 2px solid #3B241C; padding-bottom: 12px;">Private Video Session Confirmed</h2>
        <p>Howdy <strong>${customerName}</strong>,</p>
        <p>Your private video chat with Sierra Rose has been successfully scheduled and confirmed!</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; color: #F2E4DC;">
          <tr><td style="padding: 8px; border-bottom: 1px solid #3B241C;">Booking ID:</td><td style="padding: 8px; font-weight: bold; color: #D5B99A;">${booking.bookingId}</td></tr>
          <tr><td style="padding: 8px; border-bottom: 1px solid #3B241C;">Date & Time:</td><td style="padding: 8px;">${new Date(booking.scheduledDate).toLocaleDateString()} at ${booking.startTime} - ${booking.endTime}</td></tr>
          <tr><td style="padding: 8px; border-bottom: 1px solid #3B241C;">Duration:</td><td style="padding: 8px;">${booking.durationMinutes} Minutes</td></tr>
          <tr><td style="padding: 8px; border-bottom: 1px solid #3B241C;">Paid Amount:</td><td style="padding: 8px;">$${booking.priceAmount} USD</td></tr>
        </table>
        <p>You can join your private video room from your Customer Dashboard directly when the countdown ends.</p>
        <div style="margin-top: 24px;">
          <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}/dashboard/video-call/${booking.meetingRoomId}" style="background-color: #B87980; color: #fff; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">Go to Video Room</a>
        </div>
        <p style="margin-top: 32px; font-size: 12px; color: #D5B99A;">With warmth from the ranch,<br>Sierra Rose VIP Team</p>
      </div>
    `,
  };
};
