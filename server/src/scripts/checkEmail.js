require('../config/loadEnv').loadEnv();
const mailer = require('../services/mailer');
if (!mailer.isConfigured()) {
 console.error('Set EMAIL_USER and EMAIL_APP_PASSWORD in server/.env before checking SMTP.');
 process.exitCode=1;
} else {
 mailer.verifyConfiguration().then(()=>console.log('SMTP connection and authentication verified. Now request a login OTP to check inbox delivery.')).catch(error=>{console.error('SMTP verification failed:',error.code || 'CONNECTION_OR_AUTH_ERROR');process.exitCode=1;});
}
