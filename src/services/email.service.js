const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    service:'gmail',
    auth:{
        type: 'OAuth2',
        user: process.env.EMAIL_USER,
        clientId: process.env.CLIENT_ID,
        clientSecret: process.env.CLIENT_SECRET,
        refreshToken: process.env.REFRESH_TOKEN,
        accessUrl: 'https://oauth2.googleapis.com/token',
        requestTimeout: 30000,
    },
});


// Verifying the connection configuration

transporter.verify((error, success) => {
    if (error) {
        console.error('Error connection to email service:', error);
        
    } else {
        console.log('Email server is ready to send message');
        
    }
});




// Function to send email 
const sendMail = async (to , subject, text, html) => {
    try {
        const info = await transporter.sendMail({
            from: `"KoraVault Bank Backend" <${process.env.EMAIL_USER}>`, //sender address
            to,   //list of receivers
            subject,  //subject line
            text,  //plain text body
            html,  //html body
        });


        console.log('Message sent: %s', info.messageId);
        
    } catch (error) {
        console.error('Error sending email:', error);
        
    }
};

async function sendRegistrationEmail(userEmail, name){
    const subject = 'Welcome to KoraVault Bank';
    const text = `Hello ${name},\n\nThank you for registering with KoraVault Bank. We're delighted to have you on board!\n\nBest regards,\nKoraVault Bank Team`;
    const html = `<p>Hello ${name},</p><p>Thank you for registering with KoraVault Bank. We're delighted to have you on board!</p><p>Best regards,<br>KoraVault Bank Team</p>`;

    await sendMail(userEmail, subject, text, html);
}

async function sendAccountCreatedEmail(userEmail, name, account){
    const accountId = account._id.toString();
    const subject = 'Your KoraVault Bank account is ready';
    const text = `Hello ${name},\n\nYour KoraVault Bank account was created successfully.\n\nAccount ID: ${accountId}\nStatus: ${account.status}\nCurrency: ${account.currency}\n\nYou can now use your account for banking transactions.\n\nBest regards,\nKoraVault Bank Team`;
    const html = `
        <div style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.6;">
            <h2 style="color: #0f766e;">Your account is ready</h2>
            <p>Hello ${name},</p>
            <p>Your KoraVault Bank account was created successfully.</p>
            <div style="background: #f0fdfa; border-left: 4px solid #0f766e; padding: 16px; margin: 20px 0;">
                <p style="margin: 4px 0;"><strong>Account ID:</strong> ${accountId}</p>
                <p style="margin: 4px 0;"><strong>Status:</strong> ${account.status}</p>
                <p style="margin: 4px 0;"><strong>Currency:</strong> ${account.currency}</p>
            </div>
            <p>You can now use your account for banking transactions.</p>
            <p>Best regards,<br><strong>KoraVault Bank Team</strong></p>
        </div>
    `;

    await sendMail(userEmail, subject, text, html);
}

async function sendTransactionCompletedEmail(userEmail, name, transaction) {
    const transactionId = transaction._id.toString();
    const subject = 'KoraVault Bank transaction completed';
    const text = `Hello ${name},\n\nYour KoraVault Bank transaction was completed successfully.\n\nTransaction ID: ${transactionId}\nAmount: ${transaction.ammount} ${transaction.currency || 'INR'}\nStatus: ${transaction.status}\n\nBest regards,\nKoraVault Bank Team`;
    const html = `
        <div style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.6;">
            <h2 style="color: #0f766e;">Transaction completed</h2>
            <p>Hello ${name},</p>
            <p>Your KoraVault Bank transaction was completed successfully.</p>
            <div style="background: #f0fdfa; border-left: 4px solid #0f766e; padding: 16px; margin: 20px 0;">
                <p style="margin: 4px 0;"><strong>Transaction ID:</strong> ${transactionId}</p>
                <p style="margin: 4px 0;"><strong>Amount:</strong> ${transaction.ammount} ${transaction.currency || 'INR'}</p>
                <p style="margin: 4px 0;"><strong>Status:</strong> ${transaction.status}</p>
            </div>
            <p>Best regards,<br><strong>KoraVault Bank Team</strong></p>
        </div>
    `;

    await sendMail(userEmail, subject, text, html);
}

async function sendDepositCompletedEmail(userEmail, name, transaction) {
    const transactionId = transaction._id.toString();
    const subject = 'KoraVault Bank deposit completed';
    const text = `Hello ${name},\n\nYour KoraVault Bank deposit was completed successfully.\n\nTransaction ID: ${transactionId}\nAmount: ${transaction.ammount} ${transaction.currency || 'INR'}\nStatus: ${transaction.status}\n\nBest regards,\nKoraVault Bank Team`;
    const html = `
        <div style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.6;">
            <h2 style="color: #0f766e;">Deposit completed</h2>
            <p>Hello ${name},</p>
            <p>Your KoraVault Bank deposit was completed successfully.</p>
            <div style="background: #f0fdfa; border-left: 4px solid #0f766e; padding: 16px; margin: 20px 0;">
                <p style="margin: 4px 0;"><strong>Transaction ID:</strong> ${transactionId}</p>
                <p style="margin: 4px 0;"><strong>Amount:</strong> ${transaction.ammount} ${transaction.currency || 'INR'}</p>
                <p style="margin: 4px 0;"><strong>Status:</strong> ${transaction.status}</p>
            </div>
            <p>Best regards,<br><strong>KoraVault Bank Team</strong></p>
        </div>
    `;

    await sendMail(userEmail, subject, text, html);
}

module.exports = {
    sendRegistrationEmail,
    sendAccountCreatedEmail,
    sendTransactionCompletedEmail,
    sendDepositCompletedEmail
}