import nodemailer from "nodemailer";

export interface SendRFQEmailParams {
  vendorName: string;
  vendorEmail: string;
  medicineName: string;
  requestedQty: number;
  rfqNumber: string;
}

export async function sendRFQEmail(params: SendRFQEmailParams): Promise<{ success: boolean; previewUrl?: string }> {
  const { vendorName, vendorEmail, medicineName, requestedQty, rfqNumber } = params;

  let transporter: nodemailer.Transporter;

  const useSMTP = process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_USER && process.env.SMTP_PASS;

  if (useSMTP) {
    console.log("Using SMTP configuration from environment variables.");
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: process.env.SMTP_SECURE === "true", // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  } else {
    console.log("No SMTP configuration found in environment. Creating Ethereal test account...");
    // Create Ethereal test account
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
  }

  const subject = `Request For Quotation - ${medicineName} (${rfqNumber})`;
  const bodyText = `Dear ${vendorName},

Our Warehouse inventory for ${medicineName} has reached its reorder threshold.

Required Quantity: ${requestedQty}

Please provide:
* Unit Price
* Available Quantity
* Delivery SLA
* Quote Validity

Regards,
Procurement Team`;

  const bodyHtml = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid rgba(14, 125, 148, 0.2); border-radius: 10px;">
      <h2 style="color: #0e7d94; border-bottom: 2px solid #0e7d94; padding-bottom: 10px;">Request For Quotation</h2>
      <p>Dear <strong>${vendorName}</strong>,</p>
      <p>Our Warehouse inventory for <strong>${medicineName}</strong> has reached its reorder threshold.</p>
      <div style="background-color: #edf9fa; padding: 15px; border-radius: 8px; margin: 20px 0;">
        <p style="margin: 0; font-size: 16px;"><strong>Required Quantity:</strong> ${requestedQty} units</p>
        <p style="margin: 5px 0 0 0; font-size: 14px; color: #666;"><strong>RFQ Number:</strong> ${rfqNumber}</p>
      </div>
      <p>Please provide the following details in your quotation response:</p>
      <ul>
        <li><strong>Unit Price</strong></li>
        <li><strong>Available Quantity</strong></li>
        <li><strong>Delivery SLA (Days)</strong></li>
        <li><strong>Quote Validity Date</strong></li>
      </ul>
      <br />
      <p>Regards,<br /><strong>Procurement Team</strong></p>
    </div>
  `;

  try {
    const info = await transporter.sendMail({
      from: useSMTP ? (process.env.SMTP_FROM || '"Procurement Team" <procurement@nuffield.example.com>') : '"Procurement Team" <procurement@nuffield.example.com>',
      to: vendorEmail,
      subject: subject,
      text: bodyText,
      html: bodyHtml,
    });

    console.log(`[EMAIL LOG] RFQ email sent to ${vendorEmail} for ${medicineName}. Message ID: ${info.messageId}`);
    
    let previewUrl: string | undefined;
    if (!useSMTP) {
      previewUrl = nodemailer.getTestMessageUrl(info) || undefined;
      console.log(`[EMAIL LOG] Ethereal preview URL: ${previewUrl}`);
    }

    return { success: true, previewUrl };
  } catch (error) {
    console.error("[EMAIL ERROR] Failed to send RFQ email:", error);
    return { success: false };
  }
}
