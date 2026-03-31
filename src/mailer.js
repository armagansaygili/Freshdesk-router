const msal = require('@azure/msal-node');
const fetch = require('node-fetch');

const msalClient = new msal.ConfidentialClientApplication({
    auth: {
        clientId: process.env.AZURE_CLIENT_ID,
        clientSecret: process.env.AZURE_CLIENT_SECRET,
        authority: `https://login.microsoftonline.com/${process.env.AZURE_TENANT_ID}`,
    },
});

async function getAccessToken() {
    const result = await msalClient.acquireTokenByClientCredential({
        scopes: ['https://graph.microsoft.com/.default'],
    });
    return result.accessToken;
}

async function sendSurveyMail({ to, ticketId, ticketSubject, agentName, customerName, token }) {
    to = "asaygili@paperwork.com.tr";
    const base = process.env.APP_URL;
    const html = `
        <div style="font-family:sans-serif;max-width:500px;margin:auto;padding:30px">
        <h2 style="color:#333">Destek Talebiniz Hakkında</h2>
        <p>Merhaba <strong>${customerName}</strong>,</p>
        <p><strong>#${ticketId} - ${ticketSubject}</strong> konulu destek talebiniz kapatıldı.
        Size yardımcı olan temsilcimiz <strong>${agentName}</strong> hakkında
        ne düşündüğünüzü öğrenmek isteriz.</p>
        <p style="margin:30px 0;text-align:center">
            <a href="${base}/survey?token=${token}&score=bad"
            style="font-size:36px;text-decoration:none;margin:0 10px">😞</a>
            <a href="${base}/survey?token=${token}&score=ok"
            style="font-size:36px;text-decoration:none;margin:0 10px">😐</a>
            <a href="${base}/survey?token=${token}&score=good"
            style="font-size:36px;text-decoration:none;margin:0 10px">😊</a>
        </p>
        <p style="color:#999;font-size:12px">Bu ankete sadece bir kez yanıt verebilirsiniz.</p>
        </div>
    `;

    const accessToken = await getAccessToken();

    await fetch(`https://graph.microsoft.com/v1.0/users/${process.env.MAIL_FROM}/sendMail`, {
        method: 'POST',
        headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        },
        body: JSON.stringify({
        message: {
            subject: `Destek Talebiniz Hakkında - #${ticketId}`,
            body: { contentType: 'HTML', content: html },
            toRecipients: [{ emailAddress: { address: to } }],
        },
        }),
    });
}

module.exports = { sendSurveyMail };