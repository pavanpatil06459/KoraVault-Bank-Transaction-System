const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    service:'gmail',
    auth:{
        type: 'OAuth2',
        user: process.env.EMAIL_USER,
        clientId: process.env.CLIENT_ID,
        clientSecret: process.env.CLIENT_SECRET,
        refreshToken: process.env.REFRESH_TOKEN,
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


        console.log('Message send: %s', info.messageId);
        console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
        
    } catch (error) {
        console.error('Error sending email:', error);
        
    }
};

async function sendRegistrationEmail(userEmail, name){
    const subject = 'Welcome to KoraVault Bank!';
    const text = `Hello ${name},\n\n Thank you for registering at KoraVault Bank. 
    We're excited to have you on board!\n\nBest regards,\nThe KoraVault Bank Team`;
    const html = `<p>Hello ${name},</p><p>Thank you for registering at KoraVault Bank. We're excited to have
    you on board!</p><p>Best regards,<br>KoraVault Bank Team</p>`;

    await sendMail(userEmail, subject, text, html);
}

module.exports = {
    sendRegistrationEmail
}