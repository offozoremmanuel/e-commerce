"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendEmail = void 0;
const brevo_1 = require("@getbrevo/brevo");
const emailApi = new brevo_1.TransactionalEmailsApi();
emailApi.authentications.apiKey.apiKey = process.env.BREVO_API_KEY;
const sendEmail = async (to, subject, html) => {
    const message = new brevo_1.SendSmtpEmail();
    message.subject = subject;
    message.htmlContent = html;
    message.sender = {
        name: process.env.BREVO_SENDER_NAME,
        email: process.env.BREVO_SENDER_EMAIL,
    };
    message.to = [{ email: to }];
    return emailApi.sendTransacEmail(message);
};
exports.sendEmail = sendEmail;
