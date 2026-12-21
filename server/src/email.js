const nodemailer = require('nodemailer');
const crypto = require('crypto');
const { appendSentCopy } = require('./imap-sent');
const { contactLinks } = require('./belgrade-order-tracking');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 465,
  secure: true,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
});

const FROM = '"Умная тарелка" <' + (process.env.SMTP_FROM || 'noreply@voronova.online') + '>';
const PLATFORM_URL = process.env.PLATFORM_URL || 'https://plate.voronova.online';
const PERSONAL_SENDERS = {
  yulia: {
    address: process.env.SMTP_JULIA_FROM || 'yulia@voronova.online',
    fromName: 'Юлия Воронова',
    eyebrow: 'Сообщение от Юлии',
    signature: 'Ваша Юля'
  },
  hello: {
    address: process.env.SMTP_HELLO_FROM || 'hello@voronova.online',
    fromName: 'Умная тарелка',
    eyebrow: 'Отдел заботы',
    signature: 'Отдел заботы · Умная тарелка'
  }
};

function wrap(body, unsubscribeToken, showSupportFooter = false, newsletterFooter = false, newsletterFooterText = '', brand = null) {
  const brandName = brand ? escHtml(brand.name) : 'Умная&nbsp;<span style="color:#e8400a;">тарелка</span>';
  const brandUrl = PLATFORM_URL + (brand ? '/belgrade/' : '/');
  const background = brand ? '#f1f2f3' : '#f0ede7';
  const unsubLink = unsubscribeToken
    ? '<a href="' + PLATFORM_URL + '/api/unsubscribe?token=' + encodeURIComponent(unsubscribeToken) + '" style="color:#77716a; text-decoration:underline;">Отписаться от рассылки</a>'
    : '';
  const supportBlock = showSupportFooter
    ? `<tr>
	<td class="em-help" bgcolor="#faf8f5" style="background-color:#faf8f5; border-top:1px solid #e5e1db; padding:18px 36px; font-family:'Montserrat',Arial,Helvetica,sans-serif; font-size:12px; line-height:1.65; font-weight:400; color:#625d57;">Нужна помощь? Напишите на <a href="mailto:hello@voronova.online" style="color:#c73208; text-decoration:underline; font-weight:600;">hello@voronova.online</a> или в разделе <a href="${PLATFORM_URL}/cabinet.html?tab=feedback" target="_blank" style="color:#c73208; text-decoration:underline; font-weight:600;">«Связь»</a>.</td>
</tr>`
    : '';
	const standardFooter = `<tr>
	<td class="em-footer" align="center" style="border-top:1px solid #e5e1db; padding:19px 28px 21px;">
		<div style="font-family:'Playfair Display',Georgia,'Times New Roman',serif; font-size:14px; line-height:1.3; font-weight:700; color:#171717;">${brandName}</div>
		<div class="em-footer-links" style="margin-top:7px; font-family:'Montserrat',Arial,Helvetica,sans-serif; font-size:11px; line-height:1.55; color:#8a847d;"><a href="${brandUrl}" target="_blank" style="color:#77716a; text-decoration:underline;">${brand ? escHtml(brand.linkText) : 'Открыть платформу'}</a>{{UNSUBSCRIBE_LINK}}</div>
		<div class="em-footer-copy" style="margin-top:3px; font-family:'Montserrat',Arial,Helvetica,sans-serif; font-size:11px; line-height:1.55; color:#8a847d;">© 2026 Юлия Воронова</div>
	</td>
</tr>`.replace('{{UNSUBSCRIBE_LINK}}', () => unsubLink ? '&nbsp;&nbsp;·&nbsp;&nbsp;' + unsubLink : '');
  const mailingFooter = `<tr>
	<td class="em-footer" align="center" style="border-top:1px solid #e5e1db; padding:19px 28px 21px;">
		<div style="font-family:'Playfair Display',Georgia,'Times New Roman',serif; font-size:14px; line-height:1.3; font-weight:700; color:#171717;">Умная&nbsp;<span style="color:#e8400a;">тарелка</span></div>
		<div class="em-footer-note" style="margin-top:7px; font-family:'Montserrat',Arial,Helvetica,sans-serif; font-size:11px; line-height:1.55; color:#8a847d;">{{FOOTER_NOTE}}</div>
		<div class="em-footer-links" style="margin-top:3px; font-family:'Montserrat',Arial,Helvetica,sans-serif; font-size:11px; line-height:1.55; color:#8a847d;">{{UNSUBSCRIBE_LINK}}</div>
		<div class="em-footer-copy" style="margin-top:3px; font-family:'Montserrat',Arial,Helvetica,sans-serif; font-size:11px; line-height:1.55; color:#8a847d;">© 2026 Юлия Воронова</div>
	</td>
</tr>`
    .replace('{{FOOTER_NOTE}}', () => escHtml(newsletterFooterText || 'Вы получили это письмо, потому что подписались на новости проекта.'))
    .replace('{{UNSUBSCRIBE_LINK}}', () => unsubLink);
  const kitchenFooter = brand ? `<tr>
  <td class="em-kitchen-footer" style="border-top:1px solid #edeef0; padding:12px 32px; font:12px/1.5 Arial,Helvetica,sans-serif; color:#56595c;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
      <tr>
        <td style="padding-right:8px;"><a href="${escHtml(brandUrl)}" target="_blank" style="color:#585456; text-decoration:underline; text-underline-offset:3px;">${escHtml(brand.linkText)}</a>&nbsp;↗</td>
        <td align="right">© 2026 Юлия Воронова</td>
      </tr>
    </table>
  </td>
</tr>` : '';
  const footer = brand ? kitchenFooter : newsletterFooter ? mailingFooter : standardFooter;
  const masthead = brand ? `<table role="presentation" align="left" cellpadding="0" cellspacing="0" border="0">
								<tr>
									<td valign="middle" style="padding-right:10px;"><img src="${escHtml(brandUrl + 'kitchen-logo.webp')}" alt="" width="58" height="58" style="display:block; border:0; border-radius:50%; background-color:#ffffff;"></td>
									<td valign="middle" align="left">
										<div style="font:700 16px/1.2 Arial,Helvetica,sans-serif; color:#242321;">Умная <span style="color:#b93618;">тарелка</span></div>
										<div style="margin-top:3px; font:12px/1.3 Arial,Helvetica,sans-serif; color:#56595c;">${escHtml(brand.name)}</div>
									</td>
								</tr>
							</table>` : `<div style="font-family:'Montserrat',Arial,Helvetica,sans-serif; font-size:9px; line-height:1.4; font-weight:700; letter-spacing:2.2px; color:#77716a; text-transform:uppercase;">Персональный помощник в питании</div>
							<div class="em-brand" style="margin-top:8px; font-family:'Playfair Display',Georgia,'Times New Roman',serif; font-size:29px; font-weight:700; line-height:1.05; color:#171717; letter-spacing:-0.4px;">${brandName}</div>`;
  return `<!DOCTYPE html>
<html lang="${brand?.locale ?? 'ru'}" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
	<meta charset="UTF-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<meta http-equiv="X-UA-Compatible" content="IE=edge">
	<meta name="x-apple-disable-message-reformatting">
	<title>${brand ? escHtml(brand.name) : 'Умная тарелка'}</title>
	<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
	<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&family=Playfair+Display:wght@600;700;800&display=swap" rel="stylesheet">
	<style>
		body { margin:0; padding:0; width:100% !important; -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; }
		table { border-collapse:collapse; }
		a { color:#c73208; }
		.em-kitchen .em-content p { font-family:Arial,Helvetica,sans-serif !important; }
		@media only screen and (max-width:600px){
			.em-outer{ padding:16px 12px !important; }
			.em-shell{ width:100% !important; }
			.em-author{ padding:10px 12px !important; font-size:9px !important; letter-spacing:1.35px !important; }
			.em-mast{ padding:20px 20px 19px !important; }
			.em-brand{ font-size:26px !important; }
			.em-content{ padding:26px 20px 28px !important; }
			.em-h1{ font-size:23px !important; line-height:1.18 !important; }
			.em-callout td{ padding:15px 16px !important; }
			.em-help{ padding:17px 20px !important; }
			.em-footer{ padding:18px 20px 20px !important; }
			.em-footer-links a{ display:inline-block !important; margin:0 6px 5px !important; }
			.em-button{ width:100% !important; }
			.em-button-cell{ width:100% !important; }
			.em-button-link{ display:block !important; padding:14px 18px !important; text-align:center !important; }
			.em-kitchen .em-outer{ padding:12px 8px !important; }
			.em-kitchen .em-mast, .em-kitchen .em-content, .em-kitchen-help, .em-kitchen-footer{ padding-left:19px !important; padding-right:19px !important; }
			.em-kitchen .em-h1{ font-size:27px !important; }
			.em-kitchen .em-button, .em-kitchen .em-button-cell{ width:auto !important; }
			.em-kitchen .em-button-link{ display:inline-block !important; padding:13px 19px !important; }
		}
	</style>
</head>
<body style="margin:0; padding:0; background-color:${background}; -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%;">
	<div style="display:none; max-height:0; overflow:hidden; opacity:0; font-size:1px; line-height:1px; color:${background};">${brand ? escHtml(brand.preheader) : 'Персональный помощник в питании — Умная тарелка.'}</div>
	<table${brand ? ' class="em-kitchen"' : ''} role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${background}" style="background-color:${background}; -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%;">
		<tr>
			<td class="em-outer" align="center" style="padding:24px 16px;">
				${brand ? '<!--[if mso]><table role="presentation" width="552" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->' : ''}
				<table class="em-shell" role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" ${brand ? 'bgcolor="#ffffff" ' : ''}style="width:100%; max-width:${brand ? '552px' : '560px'}; background-color:#ffffff; ${brand ? 'border:1px solid #dedfdf; border-spacing:0; border-collapse:separate; border-radius:19px;' : 'border:1px solid #dedad3;'}">
					<!-- чёрная авторская полоса -->
					${brand ? '' : `<tr>
						<td class="em-author" align="center" bgcolor="#171717" style="background-color:#171717; padding:11px 20px; font-family:'Montserrat',Arial,Helvetica,sans-serif; font-size:9px; line-height:1.4; font-weight:700; letter-spacing:1.9px; color:#ffffff; text-transform:uppercase;">Юлия Воронова&nbsp;&nbsp;<span style="color:#e8400a;">●</span>&nbsp;&nbsp;Нутрициолог</td>
					</tr>`}
					<!-- шапка бренда -->
					<tr>
						<td class="em-mast" align="${brand ? 'left' : 'center'}" style="${brand ? 'padding:17px 29px; border-bottom:1px solid #edeef0; background-color:#ffffff; border-radius:18px 18px 0 0;' : 'padding:25px 28px 23px; border-bottom:1px solid #e5e1db;'}">
							${masthead}
						</td>
					</tr>
					<!-- основной контент -->
					<tr>
						<td class="em-content" style="${brand ? 'padding:23px 32px; font-family:Arial,Helvetica,sans-serif; color:#242321;' : "padding:32px 36px 34px; font-family:'Montserrat',Arial,Helvetica,sans-serif; color:#33302d;"}">${body}</td>
					</tr>
					${brand ? brand.support : supportBlock}
					${footer}
				</table>
				${brand ? '<!--[if mso]></td></tr></table><![endif]-->' : ''}
			</td>
		</tr>
	</table>
</body>
</html>`;
}

function wrapService(body) {
  return wrap(body, null, true);
}

function btn(text, url, margin = '4px 0 22px', kitchen = false) {
  const fill = kitchen ? '#b93618' : '#e8400a';
  const radius = kitchen ? '9px' : '3px';
  return `<table class="em-button" role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate; margin:${margin};">
	<tr>
		<td class="em-button-cell" align="center" bgcolor="${fill}" style="background-color:${fill}; border-radius:${radius};">
			<a class="em-button-link" href="{{URL}}" target="_blank" style="display:inline-block; padding:${kitchen ? '13px 19px' : '13px 21px'}; font-family:${kitchen ? '' : "'Montserrat',"}Arial,Helvetica,sans-serif; font-size:14px; font-weight:700; line-height:${kitchen ? '1.29' : '1.2'}; color:#ffffff; text-decoration:none; white-space:nowrap;">{{TEXT}}&nbsp;&nbsp;&rarr;</a>
		</td>
	</tr>
</table>`
    .replace('{{URL}}', () => url)
    .replace('{{TEXT}}', () => text);
}

function recipientDomain(to) {
  const match = String(to || '').match(/@([^\s>@]+)$/);
  return match ? match[1].toLowerCase() : 'invalid';
}

async function send(to, subject, html, options = {}) {
  const message = { from: options.from || FROM, to, subject, html };
  if (options.replyTo) message.replyTo = options.replyTo;
  if (options.messageId) message.messageId = options.messageId;
  const startedAt = Date.now();
  const domain = recipientDomain(to);
  try {
    const info = await transporter.sendMail(message) || {};
    console.info(JSON.stringify({
      event: 'smtp_message_accepted',
      recipientDomain: domain,
      messageId: info.messageId || null,
      acceptedCount: Array.isArray(info.accepted) ? info.accepted.length : 0,
      rejectedCount: Array.isArray(info.rejected) ? info.rejected.length : 0,
      elapsedMs: Date.now() - startedAt
    }));
    return info;
  } catch (err) {
    console.error(JSON.stringify({
      event: 'smtp_message_failed',
      recipientDomain: domain,
      errorCode: err && err.code ? err.code : null,
      responseCode: err && err.responseCode ? err.responseCode : null,
      elapsedMs: Date.now() - startedAt
    }));
    throw err;
  }
}

function escHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function heading(text, eyebrow, kitchen = false) {
  const sans = kitchen ? 'Arial,Helvetica,sans-serif' : "'Montserrat',Arial,Helvetica,sans-serif";
  const face = kitchen ? "Georgia,'Times New Roman',serif" : "'Playfair Display',Georgia,'Times New Roman',serif";
  const eyebrowHtml = eyebrow
    ? '<div style="margin:0 0 8px;font-family:' + sans + ';font-size:10px;line-height:1.4;font-weight:700;letter-spacing:1.7px;color:' + (kitchen ? '#b93618' : '#c73208') + ';text-transform:uppercase">' + eyebrow + '</div>'
    : '';
  return eyebrowHtml
    + '<h2 class="em-h1" style="margin:0 0 14px;font-family:' + face
    + (kitchen ? ';font-size:35px;line-height:1.14;font-weight:400;letter-spacing:-1px;color:#242321;overflow-wrap:break-word">'
      : ';font-size:25px;line-height:1.22;font-weight:700;letter-spacing:-0.25px;color:#171717">')
    + text + '</h2>';
}

function paragraph(html, margin = '0 0 16px', color = '#4a4642', extraStyle = '') {
  return '<p style="margin:' + margin + ';font-family:\'Montserrat\',Arial,Helvetica,sans-serif;font-size:15px;line-height:1.65;font-weight:400;color:' + color + ';' + extraStyle + '">' + html + '</p>';
}

function smallText(html, margin = '0', color = '#625d57') {
  return '<p style="margin:' + margin + ';font-family:\'Montserrat\',Arial,Helvetica,sans-serif;font-size:12px;line-height:1.65;font-weight:400;color:' + color + '">' + html + '</p>';
}

function signature(text = 'Ваша Юля') {
  return paragraph(text, '0', '#171717', 'font-weight:600;');
}

function callout(html, accent = false, backgroundColor = '#faf7f2') {
  return `<table class="em-callout" role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:4px 0 20px;border-collapse:collapse;background-color:${backgroundColor};${accent ? 'border-left:3px solid #e8400a;' : 'border:1px solid #ebe6df;'}">
	<tr>
		<td style="padding:15px 17px;font-family:'Montserrat',Arial,Helvetica,sans-serif;font-size:14px;line-height:1.65;font-weight:400;color:#4a4642;">${html}</td>
	</tr>
</table>`;
}

function statusBlock(label, value) {
  if (!value) return '';
  return callout(
    '<div style="font-size:10px;line-height:1.4;font-weight:700;letter-spacing:1.4px;color:#7c756d;text-transform:uppercase">' + label + '</div>'
    + '<div style="margin-top:4px;font-size:16px;line-height:1.45;font-weight:600;color:#171717">' + value + '</div>',
    true
  );
}

function detailTable(rows) {
  const body = rows.map(([label, value, valueStyle = '']) =>
    '<tr>'
    + '<td style="padding:5px 12px 5px 0;vertical-align:top;font-family:\'Montserrat\',Arial,Helvetica,sans-serif;font-size:12px;line-height:1.55;color:#7c756d;white-space:nowrap">' + label + '</td>'
    + '<td style="padding:5px 0;vertical-align:top;font-family:\'Montserrat\',Arial,Helvetica,sans-serif;font-size:13px;line-height:1.55;color:#33302d;' + valueStyle + '">' + value + '</td>'
    + '</tr>'
  ).join('');
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:2px 0 20px;border-collapse:collapse">' + body + '</table>';
}

function buildPersonalMessage({ sender, subject, text }) {
  const profile = PERSONAL_SENDERS[sender];
  if (!profile) throw new Error('Неизвестный профиль отправителя');
  const body =
    heading(escHtml(subject), profile.eyebrow)
    + paragraph(escHtml(text), '0 0 18px', '#4a4642', 'white-space:pre-wrap;')
    + smallText('На это письмо можно ответить напрямую.', '0 0 11px', '#7c756d')
    + signature(profile.signature);
  return {
    html: wrap(body),
    from: '"' + profile.fromName + '" <' + profile.address + '>',
    replyTo: profile.address
  };
}

function previewPersonalMessage(payload) {
  return buildPersonalMessage(payload).html;
}

function encodeHeader(value) {
  const encoded = Buffer.from(String(value), 'utf8').toString('base64');
  return encoded.match(/.{1,52}/g).map((part) => '=?UTF-8?B?' + part + '?=').join('\r\n ');
}

function makeRawPersonalMessage(to, payload, message) {
  const profile = PERSONAL_SENDERS[payload.sender];
  const boundary = 'smartplate-' + crypto.randomBytes(16).toString('hex');
  const messageId = '<' + crypto.randomBytes(16).toString('hex') + '@voronova.online>';
  const text = String(payload.text).trim() + '\n\n' + profile.signature + '\n\nНа это письмо можно ответить напрямую.';
  const base64 = (value) => Buffer.from(value, 'utf8').toString('base64').match(/.{1,76}/g).join('\r\n');
  return [
    'From: ' + encodeHeader(profile.fromName) + ' <' + profile.address + '>',
    'To: <' + to + '>',
    'Reply-To: ' + profile.address,
    'Subject: ' + encodeHeader(String(payload.subject).trim()),
    'Date: ' + new Date().toUTCString(),
    'Message-ID: ' + messageId,
    'MIME-Version: 1.0',
    'Content-Type: multipart/alternative; boundary="' + boundary + '"',
    '',
    '--' + boundary,
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: base64',
    '',
    base64(text),
    '--' + boundary,
    'Content-Type: text/html; charset=utf-8',
    'Content-Transfer-Encoding: base64',
    '',
    base64(message.html),
    '--' + boundary + '--',
    ''
  ].join('\r\n');
}

async function sendPersonalMessage(to, payload) {
  const message = buildPersonalMessage(payload);
  await send(to, String(payload.subject).trim(), message.html, {
    from: message.from,
    replyTo: message.replyTo
  });
  try {
    return { sentCopy: await appendSentCopy(payload.sender, makeRawPersonalMessage(to, payload, message)) };
  } catch (err) {
    console.error('Personal message sent-copy error:', err.message);
    return { sentCopy: { saved: false, reason: 'save_failed' } };
  }
}

// ── 1. Код для входа ──
async function sendLoginCode(to, code, ttlMinutes = 10) {
  const body =
    heading('Ваш код для входа', 'Безопасный вход')
    + callout('<div style="font-size:30px;line-height:1.3;font-weight:700;letter-spacing:8px;text-align:center;color:#171717">' + escHtml(code) + '</div>', true)
    + smallText('Код действует ' + escHtml(ttlMinutes) + ' минут. Никому не сообщайте его.<br>Если вы не запрашивали вход в «Умную тарелку», просто проигнорируйте это письмо.');
  await send(to, 'Код для входа в Умную тарелку', wrapService(body));
}

// ── 2. Welcome (первая регистрация) ──
async function sendWelcome(to, trialGranted = true) {
  const features =
    paragraph('Здесь вы найдёте:', '0 0 5px')
    + '<ul style="font-family:\'Montserrat\',Arial,Helvetica,sans-serif;font-size:15px;line-height:1.7;font-weight:400;color:#4a4642;padding-left:20px;margin:0 0 18px">'
    + '<li>Мои проверенные рецепты для всей семьи</li>'
    + '<li>Подробные пошаговые видеорецепты</li>'
    + '<li>Конструктор сбалансированной тарелки</li>'
    + '<li>Расчёт КБЖУ</li>'
    + '<li>Новый вкусный и полезный рецепт каждую неделю</li>'
    + '</ul>';

  if (!trialGranted) {
    const body =
      heading('Добро пожаловать!', 'Аккаунт создан')
      + paragraph('Ваш аккаунт в <strong>«Умной тарелке»</strong> создан.')
      + callout('Бесплатный пробный период не был активирован, так как ранее он уже использовался на этом устройстве или в вашей сети. Один пробный период предоставляется только один раз.')
      + paragraph('Чтобы получить полный доступ к платформе, оформите подписку в личном кабинете.')
      + btn('Оформить подписку', PLATFORM_URL + '/cabinet.html?tab=subscription')
      + signature();
    await send(to, 'Аккаунт создан — Умная тарелка', wrapService(body));
    return;
  }

  const body =
    heading('Рада видеть вас на «Умной тарелке»!', '7 дней бесплатно')
    + paragraph('Впереди у вас 7 бесплатных дней, чтобы познакомиться с платформой, попробовать новые рецепты и собрать свою сбалансированную тарелку. Срок пробного периода всегда можно посмотреть в личном кабинете.')
    + features
    + btn('Открыть Умную тарелку', '' + PLATFORM_URL + '/')
    + paragraph('Надеюсь, «Умная тарелка» станет вашим помощником на кухне!', '0 0 5px')
    + signature();
  await send(to, 'Добро пожаловать в Умную тарелку!', wrapService(body));
}

// ── 3. Триал истёк ──
async function sendTrialExpired(to) {
  const body =
    heading('Спасибо, что попробовали «Умную тарелку»!', 'Пробный период завершён')
    + paragraph('Ваш бесплатный пробный период завершился.')
    + paragraph('Надеюсь, моя онлайн-платформа помогла вам найти новые идеи для вкусного и сбалансированного питания для вас и вашей семьи.')
    + paragraph('Если вам понравилась «Умная тарелка», оформите подписку в личном кабинете, чтобы продолжить пользоваться платформой.')
    + btn('Оформить подписку', PLATFORM_URL + '/cabinet.html?tab=subscription&checkout=1')
    + signature();
  await send(to, 'Пробный период завершён', wrapService(body));
}

// ── 4. Подписка истекла ──
async function sendSubscriptionExpired(to) {
  const body =
    heading('Подписка завершилась', 'Статус подписки')
    + paragraph('Спасибо, что были с «Умной тарелкой»! Надеюсь, здесь вы нашли любимые рецепты и идеи для вкусного, сбалансированного питания.')
    + paragraph('Ваша подписка завершилась. Если хотите продолжить пользоваться всеми рецептами и конструктором тарелки, продлите её в личном кабинете. Буду рада, если останетесь!')
    + btn('Продлить подписку', PLATFORM_URL + '/cabinet.html?tab=subscription&checkout=1')
    + smallText('Если вы уже оплатили продление, спасибо! Доступ появится после подтверждения оплаты.', '0 0 7px')
    + signature();
  await send(to, 'Ваша подписка на «Умную тарелку» завершилась', wrapService(body));
}

// ── 4b. Подписка заканчивается через 3 дня ──
async function sendSubscriptionExpiryReminder(to, activeUntil) {
  const untilStr = activeUntil
    ? new Date(activeUntil).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : '';
  const body =
    heading('Ваша подписка скоро завершится', 'Напоминание')
    + paragraph('Надеюсь, «Умная тарелка» помогает вам готовить вкусно и разнообразно!')
    + statusBlock('Подписка активна до', untilStr)
    + paragraph('Если хотите остаться с нами, продлите её в личном кабинете заранее, чтобы продолжить пользоваться всеми рецептами и конструктором тарелки без перерыва.')
    + btn('Продлить подписку', PLATFORM_URL + '/cabinet.html?tab=subscription&checkout=1')
    + smallText('Если вы уже оплатили продление, спасибо! Доступ будет продлён после подтверждения оплаты.', '0 0 7px')
    + signature();
  await send(to, 'Ваша подписка на «Умную тарелку» скоро завершится', wrapService(body));
}

// ── 5b. Подписка продлена админом вручную ──
async function sendSubscriptionExtended(to, days, activeUntil) {
  const untilStr = activeUntil
    ? new Date(activeUntil).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : '';
  const body =
    heading('Подписка продлена', 'Статус подписки')
    + paragraph('Готово — доступ ко всем рецептам и конструктору тарелки активен.')
    + statusBlock('Доступ активен до', untilStr)
    + btn('Открыть Умную тарелку', '' + PLATFORM_URL + '/')
    + paragraph('Спасибо, что вы со мной!', '0 0 5px')
    + signature();
  await send(to, 'Подписка продлена', wrapService(body));
}

async function sendPaymentConfirmed(to, days, activeUntil, comment) {
  const untilStr = activeUntil
    ? new Date(activeUntil).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : '';
  const commentHtml = comment && String(comment).trim()
    ? smallText('Комментарий отдела заботы:', '0 0 6px', '#7c756d')
      + callout('<div style="white-space:pre-wrap">' + escHtml(comment) + '</div>')
    : '';
  const body =
    heading('Оплата подтверждена', 'Статус оплаты')
    + paragraph('Подписка на платформу <strong>«Умная тарелка»</strong> активирована.')
    + statusBlock('Доступ активен до', untilStr)
    + commentHtml
    + btn('Открыть Умную тарелку', '' + PLATFORM_URL + '/')
    + paragraph('Спасибо за доверие!', '0 0 5px')
    + signature();
  await send(to, 'Оплата подтверждена', wrapService(body));
}

// ── 5c. Платёж отклонён ──
async function sendPaymentRejected(to, reason) {
  const reasonHtml = reason && String(reason).trim()
    ? callout('<div style="white-space:pre-wrap">' + escHtml(reason) + '</div>')
    : '';
  const body =
    heading('Не удалось подтвердить платёж', 'Статус оплаты')
    + paragraph('К сожалению, нам пока не удалось подтвердить ваш платёж за подписку на платформу <strong>«Умная тарелка»</strong>.')
    + (reasonHtml ? smallText('Комментарий отдела заботы:', '0 0 6px', '#7c756d') + reasonHtml : '')
    + paragraph('Если оплата была совершена, отправьте на '
    + '<a href="mailto:hello@voronova.online" style="color:#e8400a;text-decoration:none;font-weight:600">hello@voronova.online</a> '
    + 'скриншот, на котором видны сумма, дата и получатель перевода. Мы проверим платёж ещё раз.')
    + btn('Открыть личный кабинет', PLATFORM_URL + '/cabinet.html?tab=subscription')
    + signature('Отдел заботы · Умная тарелка');
  await send(to, 'Не удалось подтвердить платёж', wrapService(body));
}

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'hello@voronova.online';

async function sendPaymentNotification(userEmail, amount, paymentDate, hasScreenshot) {
  const body =
    heading('Новая оплата на проверку', 'Внутреннее уведомление')
    + paragraph('Пользователь <strong>' + escHtml(userEmail) + '</strong> сообщил об оплате подписки:')
    + detailTable([
      ['Сумма', escHtml(amount) + ' ₽', 'font-weight:700;color:#171717;'],
      ['Дата перевода', escHtml(paymentDate)],
      ['Скриншот', hasScreenshot ? '📎 Приложен (смотрите в админке)' : 'Не приложен']
    ])
    + btn('Проверить оплату в админке', '' + PLATFORM_URL + '/admin.html')
    + smallText('Проверьте поступление и подтвердите или отклоните платёж.');
  await send(ADMIN_EMAIL, 'Новая оплата на проверку: ' + userEmail, wrap(body));
}

async function sendFeedback(userEmail, category, text, opts) {
  const labels = { wish: 'Пожелание', recipe: 'Идея рецепта', problem: 'Проблема' };
  const label = labels[category] || category;
  const isFollowUp = !!(opts && opts.followUp);
  const feedbackId = opts && opts.feedbackId ? opts.feedbackId : '';
  const feedbackIdHtml = escHtml(feedbackId);
  const labelHtml = escHtml(label);
  const subject = isFollowUp
    ? 'Уточнение к обращению #' + feedbackId
    : 'Новое обращение: ' + label;
  const intro = isFollowUp
    ? paragraph('<strong>Пользователь добавил уточнение в обращение #' + feedbackIdHtml + '</strong>')
    : '';
  const body = heading(isFollowUp ? 'Уточнение к обращению' : 'Новое обращение', 'Обратная связь')
    + intro
    + detailTable([
      ['Категория', labelHtml, 'font-weight:600;color:#171717;'],
      ['От', escHtml(userEmail)]
    ])
    + callout('<div style="white-space:pre-wrap">' + escHtml(text) + '</div>')
    + btn('Открыть обращения в админке', PLATFORM_URL + '/admin.html?tab=feedback');
  await send('hello@voronova.online', subject, wrap(body));
}

// ── 6b. Новый пользователь зарегистрирован (уведомление админу) ──
const NEW_USER_NOTIFY_ENABLED = process.env.NEW_USER_NOTIFY_ENABLED !== 'false';
const NEW_USER_NOTIFY_TO = process.env.NEW_USER_NOTIFY_TO || 'hello@voronova.online';

async function sendNewUserNotification(user, meta) {
  if (!NEW_USER_NOTIFY_ENABLED) return;
  const method = (meta && meta.method) || 'email';
  const ip = (meta && meta.ip) || '—';
  const ua = (meta && meta.userAgent) || '—';
  const trialGranted = !!(meta && meta.trialGranted);
  const now = new Date();
  const utcStr = now.toISOString();
  const mskStr = now.toLocaleString('ru-RU', { timeZone: 'Europe/Moscow', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const body =
    heading('Новый пользователь', 'Внутреннее уведомление')
    + paragraph('На платформе <strong>Умная тарелка</strong> зарегистрирован новый пользователь:')
    + detailTable([
      ['Email', escHtml(user.email || '—'), 'font-weight:700;color:#171717;'],
      ['User ID', escHtml(user.id)],
      ['Способ', escHtml(method)],
      ['Триал', trialGranted ? 'Выдан' : 'Не выдан', 'font-weight:700;color:' + (trialGranted ? '#2d7a2d' : '#8a1a1a') + ';'],
      ['Дата (МСК)', escHtml(mskStr)],
      ['Дата (UTC)', escHtml(utcStr)],
      ['IP', escHtml(ip)],
      ['User-agent', escHtml(String(ua).slice(0, 300)), 'font-size:11px;color:#77716a;word-break:break-word;']
    ])
    + btn('Открыть админку', PLATFORM_URL + '/admin.html');
  await send(NEW_USER_NOTIFY_TO, 'Новый пользователь зарегистрирован', wrap(body));
}

// ── 7. Уведомление об отзыве ──
async function sendReviewNotification(author, recipeName, stars, text, recipeId) {
  const starsStr = '★'.repeat(stars) + '☆'.repeat(5 - stars);
  const reviewUrl = PLATFORM_URL + '/recipe.html?id=' + encodeURIComponent(recipeId || '') + '#reviews-section';
  const body =
    heading('Новый отзыв', 'Внутреннее уведомление')
    + paragraph('Новый отзыв от <strong>' + escHtml(author) + '</strong> на рецепт <strong>' + escHtml(recipeName) + '</strong>:')
    + callout('<div style="font-size:18px;line-height:1.3;margin-bottom:8px;color:#e59a18">' + starsStr + '</div>'
      + '<div style="white-space:pre-wrap">' + escHtml(text) + '</div>')
    + btn('Посмотреть отзыв', reviewUrl);
  await send('hello@voronova.online', 'Новый отзыв: ' + recipeName, wrap(body));
}

async function sendReviewPhotoNotification(author, recipeName, count) {
  const body = heading('Фото блюда на проверке', 'Внутреннее уведомление')
    + paragraph('<strong>' + escHtml(author) + '</strong> добавил(а) фото к рецепту <strong>' + escHtml(recipeName) + '</strong>.')
    + paragraph('Фотографий: ' + Number(count) + '. Другие пользователи увидят их после вашего одобрения.')
    + btn('Проверить фотографии', PLATFORM_URL + '/admin.html?tab=review-photos');
  await send(ADMIN_EMAIL, 'Фото на проверке: ' + recipeName, wrap(body));
}

// ── 8. Видеорецепт набрал нужное число голосов ──
async function sendVideoRequestThresholdNotification(recipeName, recipeId, votes, goal) {
  const adminUrl = PLATFORM_URL + '/admin.html?tab=video-requests';
  const recipeUrl = PLATFORM_URL + '/recipe.html?id=' + encodeURIComponent(recipeId || '');
  const body =
    heading('Пора снимать видеорецепт', 'Достигнут порог голосов')
    + paragraph('Рецепт <strong>' + escHtml(recipeName) + '</strong> набрал <strong>' + Number(votes) + ' из ' + Number(goal) + '</strong> голосов.')
    + callout('Запрос автоматически добавлен в очередь видеорецептов.', true)
    + btn('Открыть очередь', adminUrl)
    + smallText('<a href="' + recipeUrl + '" style="color:#c73208;font-weight:600;text-decoration:underline">Открыть рецепт</a>');
  await send('hello@voronova.online', 'Нужно снять видео: ' + recipeName, wrap(body));
}

// ── 9. Рассылка новости ──
async function sendNewsletter(to, news, unsubscribeToken, displayName) {
  const item = typeof news === 'string' ? { text: news } : (news || {});
  const isRecipe = item.type === 'recipe' && item.recipeId && item.recipeName;
  const newsText = escHtml(item.text);
  const recipeName = escHtml(item.recipeName);
  const safeName = escHtml(String(displayName || '').trim());
  const greeting = safeName ? 'Привет, ' + safeName + '!' : 'Привет!';
  const subject = isRecipe ? 'Новый рецепт: ' + item.recipeName : 'Новости';
  const title = isRecipe
    ? 'Я добавила новый рецепт: <strong>' + recipeName + '</strong>.'
    : (item.title ? '<strong>' + escHtml(item.title) + '</strong>' : '');
  const buttonText = isRecipe ? 'Посмотреть рецепт' : 'Открыть Умную тарелку';
  const buttonUrl = isRecipe
    ? PLATFORM_URL + '/recipe.html?id=' + encodeURIComponent(item.recipeId)
    : PLATFORM_URL + '/';
  const body =
    heading(greeting, isRecipe ? 'Новый рецепт' : 'Новости Умной тарелки')
    + (title ? callout(title, true, '#fff4ef') : '')
    + (newsText
      ? paragraph(newsText, '0 0 16px', '#4a4642', 'white-space:pre-wrap;')
      : '')
    + signature()
    + btn(buttonText, buttonUrl, isRecipe ? '18px 0 22px' : undefined);
  await send(to, subject, wrap(body, unsubscribeToken, false, true));
}

// ── 9b. Приглашение в тестирование ──
async function sendTestingInvitation(to, unsubscribeToken, displayName) {
  const safeName = escHtml(String(displayName || '').trim());
  const greeting = safeName ? 'Привет, ' + safeName + '!' : 'Привет!';
  const taskList = [
    'Зарегистрируйтесь и войдите в аккаунт.',
    'Посмотрите каталог, категории и фильтры.',
    'Откройте несколько рецептов: описание, ингредиенты, шаги, фото и видео.',
    'Соберите минимум 3 разные тарелки: основные блюда, гарниры, салаты и соусы.',
    'Проверьте избранное, список покупок, журнал и заметки.',
    'Выйдите из аккаунта и войдите снова — сохранённые данные должны остаться на месте.',
    'Если будет возможность, приготовьте хотя бы одно блюдо по рецепту.'
  ].map((item, index) =>
    '<tr>'
    + '<td valign="top" style="width:25px;padding:0 8px 10px 0;font-family:\'Montserrat\',Arial,Helvetica,sans-serif;font-size:13px;line-height:1.6;font-weight:700;color:#e8400a">' + (index + 1) + '.</td>'
    + '<td valign="top" style="padding:0 0 10px;font-family:\'Montserrat\',Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#4a4642">' + item + '</td>'
    + '</tr>'
  ).join('');
  const feedbackList = [
    'работает неправильно;',
    'непонятно без дополнительных объяснений;',
    'неудобно на телефоне или компьютере;',
    'выглядит лишним или, наоборот, отсутствует;',
    'мешает найти рецепт или собрать тарелку.'
  ].map(item => '•&nbsp; ' + item).join('<br>');
  const body =
    heading('Приглашаю на тестирование', 'Умная тарелка')
    + paragraph(greeting)
    + paragraph('Спасибо, что согласились поучаствовать в тестировании <strong>«Умной тарелки»</strong>. Это наш семейный проект: мы создаём его сами и многое делаем впервые. Поэтому ваша внимательность и честное мнение для меня особенно ценны.')
    + callout('<strong style="color:#171717">Уже 88 рецептов.</strong><br>Каждую неделю я буду добавлять как минимум один новый — проверенный, вкусный и полезный. А идеи рецептов и улучшений от участников помогут платформе становиться удобнее.')
    + btn('Открыть Умную тарелку', PLATFORM_URL + '/')
    + paragraph('<strong style="color:#171717">Что попробовать</strong>', '0 0 11px')
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0 0 10px;border-collapse:collapse">' + taskList + '</table>'
    + paragraph('<strong style="color:#171717">На что обратить внимание</strong>', '8px 0 8px')
    + callout('<div style="white-space:normal">' + feedbackList + '</div>')
    + paragraph('<strong style="color:#171717">Если найдёте ошибку</strong>, ответьте на это письмо и, пожалуйста, напишите: что вы делали, что ожидали увидеть, что произошло. Если возможно, приложите скриншот.', '0 0 16px')
    + paragraph('Полезны не только ошибки, но и честное мнение о рецептах, навигации и самой идее платформы. После тестирования часть участников получит дополнительный бесплатный доступ — его получат те, кто действительно пользовался платформой, собирал тарелки и присылал конкретную обратную связь.', '0 0 16px')
    + paragraph('Готовьте с удовольствием!', '0 0 5px')
    + signature();
  await send(
    to,
    'Приглашение на тестирование «Умной тарелки»',
    wrap(body, unsubscribeToken, true, true, 'Вы получили это письмо, потому что согласились помочь с тестированием проекта.')
  );
}

// ── 10. Уведомление пользователю об ответе на обращение ──
async function sendFeedbackReply(to, category, originalText, replyText, displayName) {
  const labels = { wish: 'Пожелание', recipe: 'Идея рецепта', problem: 'Проблема' };
  const label = labels[category] || category;
  const safeName = escHtml(String(displayName || '').trim());
  const greeting = safeName ? 'Здравствуйте, ' + safeName + '!' : 'Здравствуйте!';
  const body =
    heading(greeting, 'Ответ на ваше обращение')
    + smallText('Категория: <strong style="color:#33302d">' + escHtml(label) + '</strong>', '0 0 7px', '#7c756d')
    + callout('<div style="white-space:pre-wrap">' + escHtml(originalText) + '</div>')
    + paragraph('<strong style="color:#171717">Юлия:</strong>', '0 0 6px')
    + paragraph(escHtml(replyText), '0 0 16px', '#4a4642', 'white-space:pre-wrap;')
    + btn('Открыть личный кабинет', '' + PLATFORM_URL + '/cabinet.html');
  await send(to, 'Ответ на ваше обращение', wrapService(body));
}

// ── 11. Уведомление пользователю об ответе Юлии на отзыв ───────────────────
async function sendReviewReply(to, recipeName, recipeId, originalText, replyText, displayName) {
  const safeName = escHtml(String(displayName || '').trim());
  const greeting = safeName ? 'Здравствуйте, ' + safeName + '!' : 'Здравствуйте!';
  const reviewUrl = PLATFORM_URL + '/recipe.html?id=' + encodeURIComponent(recipeId || '') + '#reviews-section';
  const body =
    heading(greeting, 'Ответ на ваш отзыв')
    + paragraph('Юлия ответила на ваш отзыв к рецепту <strong>' + escHtml(recipeName) + '</strong>.')
    + smallText('Ваш отзыв', '0 0 7px', '#7c756d')
    + callout('<div style="white-space:pre-wrap">' + escHtml(originalText) + '</div>')
    + paragraph('<strong style="color:#171717">Юлия:</strong>', '0 0 6px')
    + paragraph(escHtml(replyText), '0 0 16px', '#4a4642', 'white-space:pre-wrap;')
    + btn('Посмотреть ответ', reviewUrl);
  await send(to, 'Юлия ответила на ваш отзыв', wrapService(body));
}

async function sendReviewLike(to, recipeName, recipeId, type, reviewId) {
  const subject = type === 'review' ? 'Ваш отзыв понравился' : 'Ваш ответ понравился';
  const body = heading(subject, 'Лайк в Умной тарелке')
    + paragraph('Участник поставил лайк на ваш ' + (type === 'review' ? 'отзыв' : 'ответ')
      + ' к рецепту <strong>' + escHtml(recipeName) + '</strong>.')
    + btn('Открыть обсуждение', PLATFORM_URL + '/recipe.html?id=' + encodeURIComponent(recipeId) + (Number.isInteger(reviewId) && reviewId > 0 ? '#review-' + reviewId : '#reviews-section'))
    + smallText('<a href="' + PLATFORM_URL + '/cabinet.html?tab=settings" style="color:#77716a;text-decoration:underline">Отключить уведомления о лайках</a>');
  await send(to, subject, wrapService(body));
}

async function sendReviewPhotoResult(to, recipeName, recipeId, reviewId, photos, decisionKey) {
  if (!Array.isArray(photos) || !photos.length || photos.some(p=>!['approved','rejected'].includes(p.status) || (p.status==='rejected' && !p.reason?.trim()))) throw new Error('A completed photo decision and rejection reason are required');
  const {approved,total,reasons,title}=require('./review-photo-results').summary(photos);
  const name='«'+escHtml(recipeName)+'»';
  const url=PLATFORM_URL+'/recipe.html?id='+encodeURIComponent(recipeId)+'#review-'+Number(reviewId);
  let body=heading(title,'Сообщение от Юлии');
  if (approved===total) {
    body+=paragraph('Я уже опубликовала ваши фото к рецепту '+name+'. Спасибо, что делитесь тем, что у вас получилось! Мне очень приятно видеть блюда на вашей кухне.');
  } else {
    body+=paragraph(approved ? 'Я опубликовала '+approved+' из '+total+' ваших фото к рецепту '+name+'. Спасибо, что делитесь тем, что у вас получилось!' : 'Спасибо, что прислали фото к рецепту '+name+'!');
    body+=paragraph(approved ? 'К сожалению, остальные фото я пока не смогла опубликовать.' : 'К сожалению, я пока не смогла их опубликовать.');
    body+=paragraph('Причина: '+escHtml(reasons.join('; ')), '0 0 16px', '#4a4642', 'white-space:pre-wrap;');
    body+=paragraph('Буду рада, если вы загрузите другие фотографии!');
  }
  body+=btn(approved===total?'Посмотреть фото':'Перейти к отзыву',url)+signature('Ваша Юля 🧡');
  return send(to,title,wrapService(body),{replyTo:PERSONAL_SENDERS.yulia.address,
    messageId:/^[a-f0-9]{64}$/.test(decisionKey)?'<photo-result-'+decisionKey+'@voronova.online>':undefined});
}

async function sendReviewDiscussionReply(to, data, notificationId) {
  const actor = String(data.actor || 'Участник').trim();
  const title = data.is_followup ? 'Новое сообщение в обсуждении отзыва' : 'Ответ на ваш отзыв';
  const subject = actor + ' — ' + title.toLocaleLowerCase('ru-RU');
  const greeting = data.display_name?.trim() ? 'Здравствуйте, ' + escHtml(data.display_name.trim()) + '!' : 'Здравствуйте!';
  const url = PLATFORM_URL + '/recipe.html?id=' + encodeURIComponent(data.recipe_id) + '#review-' + Number(data.review_id);
  const body = heading(greeting, title)
    + paragraph('<strong>' + escHtml(actor) + '</strong> — ' + (data.is_followup ? 'новое сообщение в обсуждении отзыва к рецепту ' : 'новый ответ на ваш отзыв к рецепту ') + '<strong>' + escHtml(data.recipe_name) + '</strong>.')
    + smallText(data.is_followup ? 'Исходный отзыв' : 'Ваш отзыв', '0 0 7px', '#7c756d')
    + callout('<div style="white-space:pre-wrap">' + escHtml(data.original_text) + '</div>')
    + paragraph('<strong>' + escHtml(actor) + ':</strong>', '0 0 6px')
    + paragraph(escHtml(data.reply_text), '0 0 16px', '#4a4642', 'white-space:pre-wrap;')
    + btn('Посмотреть ответ', url)
    + smallText('<a href="' + PLATFORM_URL + '/cabinet.html?tab=settings#review-replies-settings" style="color:#77716a;text-decoration:underline">Настроить уведомления об ответах</a>');
  return send(to, subject, wrapService(body), { messageId: '<review-reply-' + notificationId + '@voronova.online>' });
}

const BELGRADE_EMAIL_TEXT = {
  ru: { title: 'Нужна помощь?', message: app => 'Написать в ' + app, name: 'Кухня Юлии Вороновой',
    linkText: 'Открыть магазин', orderLabel: 'Мой заказ', orderNumber: 'Заказ №', confirm: 'Подтвердить',
    telegramLabel: 'Следить за заказом в Telegram', telegramStart: 'В Telegram нажмите «Старт», чтобы получать обновления по заказу.',
    confirmationHint: 'На странице заказа подтвердите это время или предложите другое.' },
  'sr-Latn': { title: 'Potrebna vam je pomoć?', message: app => 'Pišite nam na ' + app + 'u', name: 'Kuhinja Julije Voronove',
    linkText: 'Otvori prodavnicu', orderLabel: 'Moja porudžbina', orderNumber: 'Porudžbina br. ', confirm: 'Potvrdi',
    telegramLabel: 'Prati porudžbinu na Telegramu', telegramStart: 'U Telegramu pritisnite „Start” da biste dobijali novosti o porudžbini.',
    confirmationHint: 'Na stranici porudžbine potvrdite ovaj termin ili predložite drugi.' },
  en: { title: 'Need help?', message: app => 'Message us on ' + app, name: 'Yulia Voronova’s Kitchen',
    linkText: 'Open the shop', orderLabel: 'My order', orderNumber: 'Order #', confirm: 'Confirm',
    telegramLabel: 'Track your order on Telegram', telegramStart: 'In Telegram, tap Start to receive updates about your order.',
    confirmationHint: 'Open your order to confirm this time or suggest another.' }
};

function belgradeSupport(text) {
  const { whatsapp, viber } = contactLinks();
  // Font Awesome Free 6.7.2 brand glyphs, recolored (CC BY 4.0, https://fontawesome.com/license/free).
  const messengers = [
    ['Telegram', 'https://t.me/+380631666403'],
    ['WhatsApp', whatsapp],
    ['Viber', viber]
  ].filter(([, url]) => url).map(([name, url]) => {
    const label = escHtml(text.message(name));
    const icon = PLATFORM_URL + '/belgrade/images/email-' + name.toLowerCase() + '.png';
    return `<td style="padding-right:7px;">
      <a href="${escHtml(url)}" target="_blank" aria-label="${label}" title="${label}" style="color:#585456;">
        <img src="${escHtml(icon)}" alt="${name}" width="44" height="44" style="display:block; border:0; font:9px/1.2 Arial,Helvetica,sans-serif; color:#242321;">
      </a>
    </td>`;
  }).join('');
  return `<tr>
    <td class="em-kitchen-help" bgcolor="#f6f7f7" style="background-color:#f6f7f7; border-top:1px solid #edeef0; padding:15px 32px; font:13px/1.5 Arial,Helvetica,sans-serif; color:#242321;">
      <strong>${escHtml(text.title)}</strong>
      <div style="margin-top:4px;">
        <a href="mailto:hello@voronova.online" style="display:inline-block; margin-right:12px; color:#585456; text-decoration:underline; text-underline-offset:3px;">hello@voronova.online</a>
        <a href="tel:+381631666403" style="display:inline-block; color:#585456; text-decoration:underline; text-underline-offset:3px;">+381 63 166 6403</a>
      </div>
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:8px;"><tr>${messengers}</tr></table>
    </td>
  </tr>`;
}

function belgradeAmounts(rows) {
  const cells = rows.map(({ label, value, total }) => {
    const style = total ? 'border-top:1px solid #dedfdf; padding-top:9px; font-weight:700;' : '';
    return `<tr>
      <td style="padding:4px 12px 4px 0; ${style}">${escHtml(label)}</td>
      <td align="right" style="padding:4px 0; ${style}${total ? ' font-size:18px;' : ''}">${escHtml(value)}</td>
    </tr>`;
  }).join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 15px; border-collapse:separate;">
    <tr><td bgcolor="#f5f6f6" style="padding:10px 15px; border-radius:12px; background-color:#f5f6f6;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font:15px/1.4 Arial,Helvetica,sans-serif; color:#242321;">${cells}</table>
    </td></tr>
  </table>`;
}

function sendBelgradeEmail(to, subject, body, { locale, preheader, messageId }) {
  const text = BELGRADE_EMAIL_TEXT[locale];
  const { name, linkText } = text;
  const html = wrap(body, null, false, false, '', { name, linkText, locale, preheader, support: belgradeSupport(text) });
  return send(to, subject, html, {
    from: { name, address: process.env.SMTP_FROM || 'noreply@voronova.online' },
    replyTo: 'hello@voronova.online', messageId
  });
}

function sendBelgradeOrderVerification(to, { locale, code }) {
  const [subject, instructions] = {
    ru: ['Код для оформления заказа', 'Введите этот код на странице оформления заказа. Код действует 10 минут.'],
    'sr-Latn': ['Kod za slanje porudžbine', 'Unesite ovaj kod na stranici za poručivanje. Kod važi 10 minuta.'],
    en: ['Your order verification code', 'Enter this code on the checkout page. The code expires in 10 minutes.']
  }[locale];
  return sendBelgradeEmail(to, subject, heading(escHtml(code), subject, true) + paragraph(instructions), { locale, preheader: instructions });
}

function sendBelgradeDiscount(to, { value, terms, url, code, message }) {
  const name = 'Кухня Юлии Вороновой';
  const subject = value + ' на любимые блюда · ' + name;
  const html = '<!doctype html><html lang="ru"><body style="margin:0;padding:20px 8px;background:#f5efe7">'
    + '<div style="margin:auto;max-width:430px;border-radius:24px;background:#fffefa;text-align:center;color:#332018;font:16px/1.5 Arial,sans-serif">'
    + '<div style="padding:24px"><img src="' + PLATFORM_URL + '/belgrade/kitchen-logo.webp" width="54" alt="">'
    + '<div style="font-size:18px"><b>Умная <span style="color:#bc370f">тарелка</span></b> · ' + name + '</div>'
    + '<div style="font:bold 54px Georgia;color:#bc370f;margin-top:22px">' + escHtml(value) + '</div>'
    + '<strong style="font:bold 24px Georgia">на любимые блюда</strong>'
    + '<p>' + escHtml(message).replace('В знак благодарности буду рада сделать для вас скидку', '<strong>$&</strong>').replace(/\r?\n/g, '<br>') + '</p>'
    + '<img src="' + PLATFORM_URL + '/belgrade/yulia-writing.gif" width="245" style="max-width:100%" alt="С теплом, Ваша Юля 💚">'
    + '<p style="font-size:14px;color:#725f54">' + escHtml(terms) + '</p></div>'
    + '<div style="border-top:2px dashed #e8d6c7;padding:20px">Персональный код<br><b>' + escHtml(code) + '</b><br><br>'
    + '<a style="display:inline-block;padding:15px;background:#bc370f;border-radius:12px;color:#fff;text-decoration:none" href="'
    + escHtml(url) + '">Выбрать блюда со скидкой</a></div></div></body></html>';
  return send(to, subject, html, { from: { name, address: process.env.SMTP_FROM || 'noreply@voronova.online' },
    replyTo: 'hello@voronova.online' });
}

function sendBelgradeOrderMessage(to, { reference, locale, text, subject }) {
  if (!Object.hasOwn(BELGRADE_EMAIL_TEXT, locale)) locale = 'ru';
  const orderLabel = BELGRADE_EMAIL_TEXT[locale].orderNumber + reference;
  const body = heading(escHtml(subject || orderLabel), subject ? escHtml(orderLabel) : '', true)
    + paragraph(escHtml(text).replace(/\r\n?|\n/g, '<br>'));
  return sendBelgradeEmail(to, subject ?? orderLabel, body, { locale, preheader: text.split(/[\r\n]/, 1)[0].slice(0, 150) });
}

function sendBelgradeOrderUpdate(to, subject, lines, id, locale = 'ru', orderUrl, scheduleOffer = null, telegramLink) {
  if (!Object.hasOwn(BELGRADE_EMAIL_TEXT, locale)) locale = 'ru';
  const text = BELGRADE_EMAIL_TEXT[locale];
  const orderLink = orderUrl && !scheduleOffer ? btn(escHtml(text.orderLabel), escHtml(orderUrl), '0', true) : '';
  const intro = scheduleOffer?.options ? heading(escHtml(scheduleOffer.heading), escHtml(subject), true)
    + paragraph(escHtml(scheduleOffer.intro))
    + scheduleOffer.options.map(option => paragraph(escHtml(option), '0 0 8px')).join('')
    + (scheduleOffer.feeNote ? paragraph(escHtml(scheduleOffer.feeNote), '0 0 8px') : '')
    + (orderUrl ? btn(escHtml(scheduleOffer.label), escHtml(orderUrl), '4px 0 18px', true) : '')
    : scheduleOffer ? heading(escHtml(scheduleOffer.time), escHtml(subject), true)
    + paragraph(escHtml(scheduleOffer.question), '0 0 8px')
    + (scheduleOffer.feeNote ? paragraph(escHtml(scheduleOffer.feeNote), '0 0 8px') : '')
    + (orderUrl ? btn(escHtml(text.confirm), escHtml(orderUrl), '4px 0 8px', true) + smallText(text.confirmationHint, '0 0 18px') : '')
    : heading(escHtml(subject), '', true);
  const telegram = telegramLink
    ? smallText(escHtml(text.telegramStart), '16px 0 8px') + btn(escHtml(text.telegramLabel), escHtml(telegramLink), '0', true)
    : '';
  const body = intro + lines.map(line => Array.isArray(line) ? belgradeAmounts(line) : paragraph(escHtml(line))).join('') + orderLink + telegram;
  const preheader = scheduleOffer?.options ? scheduleOffer.options.join(' · ') :
    scheduleOffer ? scheduleOffer.time + ' · ' + scheduleOffer.question : lines[0] ?? subject;
  return sendBelgradeEmail(to, subject, body, { locale, preheader, messageId: '<belgrade-order-' + id + '@voronova.online>' });
}

module.exports = {
  sendBelgradeOrderUpdate,
  sendBelgradeDiscount,
  sendBelgradeOrderMessage,
  sendBelgradeOrderVerification,
  sendReviewDiscussionReply,
  sendReviewPhotoResult,
  sendReviewLike,
  sendLoginCode,
  sendWelcome,
  sendTrialExpired,
  sendSubscriptionExpired,
  sendSubscriptionExpiryReminder,
  sendPaymentConfirmed,
  sendPaymentRejected,
  sendSubscriptionExtended,
  sendPaymentNotification,
  sendNewUserNotification,
  sendFeedback,
  sendFeedbackReply,
  sendReviewReply,
  sendReviewNotification,
  sendReviewPhotoNotification,
  sendVideoRequestThresholdNotification,
  sendNewsletter,
  sendTestingInvitation,
  previewPersonalMessage,
  sendPersonalMessage
};
