import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const path = require('path');
const Module = require('module');

const sendMail = vi.fn().mockResolvedValue(true);
const appendSentCopy = vi.fn().mockResolvedValue({ saved: true });
let email;

function registerMock(moduleName, exports) {
  const resolved = require.resolve(moduleName);
  const mod = new Module(resolved);
  mod.exports = exports;
  mod.loaded = true;
  require.cache[resolved] = mod;
}

beforeAll(() => {
  registerMock('nodemailer', {
    createTransport: () => ({ sendMail })
  });
  registerMock(path.resolve(import.meta.dirname, '..', 'src', 'imap-sent.js'), { appendSentCopy });
  const emailPath = path.resolve(import.meta.dirname, '..', 'src', 'email.js');
  delete require.cache[require.resolve(emailPath)];
  email = require(emailPath);
});

it('escapes personal reply notifications and links to the exact review and independent settings', async () => {
  sendMail.mockClear();
  await email.sendReviewDiscussionReply('owner@example.test', { actor:'Юлия <script>',display_name:'Мишель <b>',recipe_name:'Каша <img>',recipe_id:'oats&x=1',review_id:65,original_text:'Мой <отзыв>',reply_text:'Ответ <script>alert(1)</script>' }, 123);
  const message=sendMail.mock.calls[0][0];
  expect(message.messageId).toBe('<review-reply-123@voronova.online>');
  expect(message.html).toContain('Мишель &lt;b&gt;');expect(message.html).toContain('Юлия &lt;script&gt;');
  expect(message.html).not.toContain('<script>');expect(message.html).toContain('id=oats%26x%3D1#review-65');
  expect(message.html).toContain('review-replies-settings');
});

it('describes a reviewer follow-up as a discussion message to the administrator', async () => {
  sendMail.mockClear();
  await email.sendReviewDiscussionReply('admin@example.test', { actor:'Заиц',is_followup:true,recipe_name:'Каша',recipe_id:'oats',review_id:65,original_text:'Отзыв',reply_text:'Уточнение' }, 124);
  const message=sendMail.mock.calls[0][0];
  expect(message.subject).toBe('Заиц — новое сообщение в обсуждении отзыва');
  expect(message.html).toContain('Исходный отзыв');
  expect(message.html).toContain('id=oats#review-65');
});

beforeEach(() => {
  sendMail.mockClear();
  appendSentCopy.mockClear();
});

describe('email template escaping', () => {
  it('sends an escaped Kitchen discount card with an animated signature and a personal link', async () => {
    const url = 'https://plate.voronova.online/belgrade/#gift=ABC123';
    await email.sendBelgradeDiscount('buyer@example.test', {
      message: 'Анна, <script> & спасибо!', terms: 'До 2030', url, code: 'ABC123', value: '−10%'
    });
    const mail = sendMail.mock.calls[0][0];
    expect(mail.from.name).toBe('Кухня Юлии Вороновой');
    expect(mail.html).toContain('Анна, &lt;script&gt; &amp; спасибо!');
    expect(mail.html).toContain('/belgrade/yulia-writing.gif');
    expect(mail.html).toContain(url);
  });
  it.each([
    ['ru', 'Кухня Юлии Вороновой', 'Открыть магазин'],
    ['sr-Latn', 'Kuhinja Julije Voronove', 'Otvori prodavnicu'],
    ['en', 'Yulia Voronova’s Kitchen', 'Open the shop'],
    ['unknown', 'Кухня Юлии Вороновой', 'Открыть магазин']
  ])('uses the storefront logo and Kitchen name in order emails in %s', async (locale, name, linkText) => {
    await email.sendBelgradeOrderUpdate('buyer@example.test', 'Order <123>', ['Delivery <confirmed>'], 'ORDER-1', locale);

    const message = sendMail.mock.calls[0][0];
    expect(message.from.name).toBe(name);
    expect(message.replyTo).toBe('hello@voronova.online');
    expect(message.messageId).toBe('<belgrade-order-ORDER-1@voronova.online>');
    expect(message.html).toContain('lang="' + (locale === 'unknown' ? 'ru' : locale) + '"');
    expect(message.html).toContain('<title>' + name + '</title>');
    const masthead = message.html.match(/class="em-mast"[\s\S]*?<\/table>/)?.[0];
    expect(masthead).toContain('/belgrade/kitchen-logo.webp');
    expect(masthead).toContain('Умная <span style="color:#b93618;">тарелка</span>');
    expect(masthead).toContain('>' + name + '</div>');
    expect(message.html).toContain('/belgrade/"');
    expect(message.html).toContain('>' + linkText + '</a>');
    expect(message.html).toContain('Order &lt;123&gt;');
    expect(message.html).toContain('Delivery &lt;confirmed&gt;');
    expect(message.html).not.toContain('class="em-author"');
  });

  it('formats the Kitchen order total, opens the tracked order, and labels the messenger icons', async () => {
    const orderUrl = 'https://plate.voronova.online/belgrade/order.html#tracked-order';
    const summary = [
      { label: 'Сумма товаров', value: '390 RSD' },
      { label: 'Доставка', value: '0 RSD' },
      { label: 'Итого', value: '390 RSD', total: true }
    ];
    await email.sendBelgradeOrderUpdate('buyer@example.test', 'Заказ №BG-TEST',
      ['Ваш заказ получен и ожидает подтверждения.', summary], 'ORDER-1', 'ru', orderUrl);
    const { html } = sendMail.mock.lastCall[0];
    expect(html).toContain('bgcolor="#f1f2f3"');
    expect(html).toContain('bgcolor="#b93618"');
    expect(html).toMatch(/bgcolor="#f5f6f6"[\s\S]*>Сумма товаров<\/td>[\s\S]*>0 RSD<\/td>[\s\S]*font-size:18px;">390 RSD<\/td>/);
    expect(html).toMatch(/href="[^"]*#tracked-order"[^>]*>Мой заказ&nbsp;&nbsp;&rarr;<\/a>/);
    expect(html).toContain('href="mailto:hello@voronova.online"');
    expect(html).toContain('href="tel:+381631666403"');
    expect(html).toMatch(/href="https:\/\/t\.me\/\+380631666403"[^>]*>[\s\S]*?email-telegram\.png" alt="Telegram"/);
  });

  it('explains how to start Telegram tracking in an order receipt email', async () => {
    const telegramLink = 'https://t.me/TestKitchenBot?start=BG-ABC123_order';
    await email.sendBelgradeOrderUpdate('buyer@example.test', 'Заказ №BG-ABC123', [], 'ORDER-1', 'ru',
      'https://plate.voronova.online/belgrade/order.html#tracked-order', null, telegramLink);
    const { html } = sendMail.mock.lastCall[0];
    expect(html).toContain('В Telegram нажмите «Старт», чтобы получать обновления по заказу.');
    expect(html).toContain('href="' + telegramLink + '"');
    expect(html).toContain('Следить за заказом в Telegram');
  });

  it('sends a manual order message with Kitchen branding, a reply address and escaped multiline text', async () => {
    await email.sendBelgradeOrderMessage('buyer@example.test', {
      reference: 'BG-TEST', locale: 'sr-Latn', text: 'Zdravo {{FOOTER}}!\r\n\r\nA&B <script>'
    });
    const message = sendMail.mock.lastCall[0];
    expect(message.to).toBe('buyer@example.test');
    expect(message.from.name).toBe('Kuhinja Julije Voronove');
    expect(message.replyTo).toBe('hello@voronova.online');
    expect(message.subject).toBe('Porudžbina br. BG-TEST');
    expect(message.html).toContain('/belgrade/kitchen-logo.webp');
    expect(message.html).toContain('Zdravo {{FOOTER}}!<br><br>A&amp;B &lt;script&gt;');
    expect(message.html).toContain('>Otvori prodavnicu</a>');
  });

  it('uses the edited subject and the Kitchen reply address for a feedback email', async () => {
    await email.sendBelgradeOrderMessage('buyer@example.test', {
      reference: 'BG-TEST', locale: 'en', subject: 'How were the <cutlets>?', text: 'Hi!\nAny suggestions?'
    });
    const message = sendMail.mock.lastCall[0];
    expect(message.subject).toBe('How were the <cutlets>?');
    expect(message.replyTo).toBe('hello@voronova.online');
    expect(message.html).toContain('How were the &lt;cutlets&gt;?');
    expect(message.html).toContain('Order #BG-TEST');
    expect(message.html).toContain('Hi!<br>Any suggestions?');
  });

  it('puts the proposed date and time before the confirmation button and links both support chats', async () => {
    vi.stubEnv('BELGRADE_WHATSAPP_PHONE', '+381 63 1234567');
    vi.stubEnv('BELGRADE_VIBER_CHAT_URL', 'https://viber.me/381631234567');
    const orderUrl = 'https://plate.voronova.online/belgrade/order.html#c3f75c07-c354-4fce-8409-36e232fb4a18';
    const offer = { question: 'Подходит ли вам это время получения?', time: '15 июня 2099 г. · 12:00–14:00 (по Белграду)',
      feeNote: 'Доставка стоит 200 RSD.' };
    try {
      await email.sendBelgradeOrderUpdate('buyer@example.test', 'Заказ №123', ['Итого · 400 RSD'], 'ORDER-1', 'ru', orderUrl, offer);
      const { html } = sendMail.mock.lastCall[0];
      expect(html).toContain(offer.time + ' · ' + offer.question);
      const timeHeading = html.match(/<h2 class="em-h1"[^>]*>15 июня 2099 г\. · 12:00–14:00 \(по Белграду\)<\/h2>/)?.[0];
      expect(timeHeading).toBeTruthy();
      const button = html.match(/<a class="em-button-link"[^>]*>Подтвердить&nbsp;&nbsp;&rarr;<\/a>/)?.[0];
      expect(button).toContain('href="' + orderUrl + '"');
      expect(html.indexOf(timeHeading)).toBeLessThan(html.indexOf(button));
      expect(html.indexOf(offer.feeNote)).toBeLessThan(html.indexOf(button));
      expect(html.indexOf(button)).toBeLessThan(html.indexOf('Итого · 400 RSD'));
      expect(html).toContain('На странице заказа подтвердите это время или предложите другое.');
      expect(html).toMatch(/href="https:\/\/wa\.me\/381631234567"[^>]*aria-label="Написать в WhatsApp"[^>]*>\s*<img [^>]*email-whatsapp\.png" alt="WhatsApp"/);
      expect(html).toMatch(/href="https:\/\/viber\.me\/381631234567"[^>]*aria-label="Написать в Viber"[^>]*>\s*<img [^>]*email-viber\.png" alt="Viber"/);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('sends personal photo approval, rejection reasons and partial results with safe review links', async () => {
    await email.sendReviewPhotoResult('user@example.test','Каша <script>','recipe & test',17,[{status:'approved'}],'a'.repeat(64));
    let message=sendMail.mock.calls.at(-1)[0];
    expect(message.subject).toBe('Ваши фото опубликованы');
    expect(message.html).toContain('Я уже опубликовала ваши фото');expect(message.html).toContain('Ваша Юля 🧡');
    expect(message.html).toContain('id=recipe%20%26%20test#review-17');
    expect(message.messageId).toBe('<photo-result-'+'a'.repeat(64)+'@voronova.online>');
    await email.sendReviewPhotoResult('user@example.test','Каша <script>','recipe',17,[{status:'rejected',reason:'Личные данные <img src=x>'}]);
    message=sendMail.mock.calls.at(-1)[0];
    expect(message.subject).toBe('Результат проверки ваших фото');
    expect(message.html).toContain('Личные данные &lt;img src=x&gt;');expect(message.html).not.toContain('<img src=x>');
    expect(message.html).not.toContain('<script>');expect(message.html).toContain('Буду рада');
    await email.sendReviewPhotoResult('user@example.test','Каша','recipe',17,[{status:'approved'},{status:'rejected',reason:'Другое блюдо'}]);
    expect(sendMail.mock.calls.at(-1)[0].subject).toBe('Опубликовано 1 из 2 ваших фото');
  });
  it('escapes like notifications and links to the exact review and notification settings', async () => {
    await email.sendReviewLike('user@example.test', '<script>Каша</script>', 'recipe & test', 'comment', 17);
    const message = sendMail.mock.calls[0][0];
    expect(message.subject).toBe('Ваш ответ понравился');
    expect(message.html).toContain('&lt;script&gt;Каша&lt;/script&gt;');
    expect(message.html).not.toContain('<script>Каша</script>');
    expect(message.html).toContain('id=recipe%20%26%20test#review-17');
    expect(message.html).toContain('/cabinet.html?tab=settings');
  });
  it('escapes dish photo notification fields and links only to the protected moderation queue', async () => {
    await email.sendReviewPhotoNotification('<img src=x>', '<script>recipe</script>', 3);
    const message = sendMail.mock.calls[0][0];
    expect(message.html).not.toContain('<img src=x>');
    expect(message.html).toContain('&lt;script&gt;recipe&lt;/script&gt;');
    expect(message.html).toContain('/admin.html?tab=review-photos');
    expect(message.html).not.toContain('/content/review-photos/');
  });
  it('escapes user-controlled feedback fields in admin emails', async () => {
    await email.sendFeedback(
      'bad@example.com"><img src=x>',
      '<b>legacy</b>',
      '<img src=x onerror=alert(1)>& " \'',
      { followUp: true, feedbackId: '7"><svg' }
    );

    const message = sendMail.mock.calls[0][0];
    expect(message.to).toBe('hello@voronova.online');
    expect(message.html).not.toContain('<img src=x');
    expect(message.html).not.toContain('<b>legacy</b>');
    expect(message.html).not.toContain('<svg');
    expect(message.html).toContain('bad@example.com&quot;&gt;&lt;img src=x&gt;');
    expect(message.html).toContain('&lt;b&gt;legacy&lt;/b&gt;');
    expect(message.html).toContain('&lt;img src=x onerror=alert(1)&gt;&amp; &quot; &#39;');
    expect(message.html).toContain('#7&quot;&gt;&lt;svg');
  });

  it('escapes user and admin feedback text in reply emails', async () => {
    await email.sendFeedbackReply(
      'user@example.com',
      '<script>legacy</script>',
      '<img src=x onerror=alert(1)>',
      'reply <b>bold</b> & "quote"',
      'Юлия <Admin>'
    );

    const message = sendMail.mock.calls[0][0];
    expect(message.to).toBe('user@example.com');
    expect(message.html).not.toContain('<script>legacy</script>');
    expect(message.html).not.toContain('<img src=x');
    expect(message.html).not.toContain('<b>bold</b>');
    expect(message.html).toContain('Юлия &lt;Admin&gt;');
    expect(message.html).toContain('&lt;script&gt;legacy&lt;/script&gt;');
    expect(message.html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(message.html).toContain('reply &lt;b&gt;bold&lt;/b&gt; &amp; &quot;quote&quot;');
  });

  it('uses the branded service template and escapes fields in review reply emails', async () => {
    await email.sendReviewReply(
      'user@example.com',
      'Уха <script>',
      'salmon-ukha',
      '<img src=x onerror=alert(1)>',
      'Спасибо <b>за вопрос</b>',
      'Анна <Admin>'
    );

    const message = sendMail.mock.calls[0][0];
    expect(message.to).toBe('user@example.com');
    expect(message.subject).toBe('Юлия ответила на ваш отзыв');
    expect(message.html).toContain('class="em-shell"');
    expect(message.html).toContain('width="100%"');
    expect(message.html).toContain('/cabinet.html?tab=feedback');
    expect(message.html).toContain('/recipe.html?id=salmon-ukha#reviews-section');
    expect(message.html).toContain('Анна &lt;Admin&gt;');
    expect(message.html).toContain('Уха &lt;script&gt;');
    expect(message.html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(message.html).toContain('Спасибо &lt;b&gt;за вопрос&lt;/b&gt;');
  });
});

describe('email visual system', () => {
  it('uses the compact responsive wrapper across every notification type', async () => {
    await email.sendLoginCode('user@example.com', '123456');
    expect(sendMail.mock.calls[0][0].html).toContain('Код действует 10 минут.');
    await email.sendWelcome('user@example.com', true);
    await email.sendWelcome('user@example.com', false);
    await email.sendTrialExpired('user@example.com');
    await email.sendSubscriptionExpired('user@example.com');
    await email.sendSubscriptionExpiryReminder('user@example.com', '2026-07-04T00:00:00.000Z');
    const expiryReminder = sendMail.mock.calls.at(-1)[0];
    expect(expiryReminder.subject).toBe('Ваша подписка на «Умную тарелку» скоро завершится');
    expect(expiryReminder.html).toContain('04.07.2026');
    await email.sendSubscriptionExtended('user@example.com', 30, '2026-07-04T00:00:00.000Z');
    await email.sendPaymentConfirmed('user@example.com', 30, '2026-07-04T00:00:00.000Z', 'Спасибо');
    await email.sendPaymentRejected('user@example.com', 'Нужен более чёткий скриншот');
    await email.sendPaymentNotification('user@example.com', '990', '28.06.2026', true);
    await email.sendFeedback('user@example.com', 'wish', 'Добавьте новый рецепт');
    await email.sendNewUserNotification(
      { id: 'user-1', email: 'user@example.com' },
      { method: 'email', ip: '127.0.0.1', userAgent: 'Vitest', trialGranted: true }
    );
    await email.sendReviewNotification('Анна', 'Омлет', 5, 'Очень вкусно', 'omelet');
    await email.sendVideoRequestThresholdNotification('Омлет', 'omelet', 100, 100);
    await email.sendNewsletter(
      'user@example.com',
      { type: 'recipe', recipeId: 'omelet', recipeName: 'Омлет', text: 'Новый рецепт уже на платформе' },
      'unsubscribe-token',
      'Анна'
    );
    await email.sendTestingInvitation('user@example.com', 'testing-token', 'Анна');
    await email.sendPersonalMessage('user@example.com', {
      sender: 'hello', subject: 'Личное сообщение', text: 'Здравствуйте!', displayName: 'Анна'
    });
    await email.sendFeedbackReply('user@example.com', 'wish', 'Моё обращение', 'Спасибо за идею', 'Анна');
    await email.sendReviewReply('user@example.com', 'Омлет', 'omelet', 'Мой отзыв', 'Спасибо!', 'Анна');

    expect(sendMail).toHaveBeenCalledTimes(19);
    for (const [message] of sendMail.mock.calls) {
      expect(message.html).toContain('class="em-shell"');
      expect(message.html).toContain('width="100%"');
      expect(message.html).toContain('max-width:560px');
      expect(message.html).toContain('class="em-content"');
      expect(message.html).toContain('-webkit-text-size-adjust:100%');
      expect(message.html).toContain('font-size:25px');
      expect(message.html).not.toContain('padding:17px 38px');
      expect(message.html).not.toContain('font-size:22px;color:#111');
    }
  });

  it('keeps CTA buttons compact and preserves support and unsubscribe links', async () => {
    await email.sendSubscriptionExtended('user@example.com', 30, '2026-07-04T00:00:00.000Z');
    const serviceMessage = sendMail.mock.calls[0][0];
    expect(serviceMessage.html).toContain('padding:13px 21px');
    expect(serviceMessage.html).toContain('background-color:#e8400a');
    expect(serviceMessage.html).toContain('class="em-button"');
    expect(serviceMessage.html).toContain('class="em-shell"');
    expect(serviceMessage.html).toContain('style="width:100%; max-width:560px;');
    expect(serviceMessage.html).toContain('.em-shell{ width:100% !important; }');
    expect(serviceMessage.html).toContain('.em-button{ width:100% !important; }');
    expect(serviceMessage.html).toContain('.em-button-link{ display:block !important; padding:14px 18px !important; text-align:center !important; }');
    expect(serviceMessage.html).toContain('/cabinet.html?tab=feedback');

    await email.sendNewsletter('user@example.com', 'Новости платформы', 'token with spaces');
    const newsletterMessage = sendMail.mock.calls[1][0];
    expect(newsletterMessage.html).toContain('/api/unsubscribe?token=token%20with%20spaces');
  });

  it('personalizes newsletter greeting and uses the mailing-only footer', async () => {
    await email.sendNewsletter('user@example.com', 'Тестовая новость', 'unsubscribe-token', 'Анна <Иванова>');
    const personalized = sendMail.mock.calls[0][0].html;
    expect(personalized).toContain('Привет, Анна &lt;Иванова&gt;!');
    expect(personalized).not.toContain('>Новости</p>');
    expect(personalized.indexOf('Ваша Юля')).toBeLessThan(personalized.indexOf('Открыть Умную тарелку'));
    expect(personalized).toContain('Вы получили это письмо, потому что подписались на новости проекта.');
    expect(personalized).toContain('Отписаться от рассылки');
    expect(personalized).toContain('class="em-footer-note"');
    expect(personalized).toContain('class="em-footer-copy"');
    expect(personalized).toContain('© 2026 Юлия Воронова');
    expect(personalized).not.toContain('Открыть платформу');

    await email.sendNewsletter('user@example.com', 'Ещё одна новость', 'unsubscribe-token');
    const generic = sendMail.mock.calls[1][0].html;
    expect(generic).toContain('Привет!');
    expect(generic).not.toContain('Привет, !');
  });

  it('keeps a text news title separate and escapes both title and body', async () => {
    await email.sendNewsletter('user@example.com', {
      type: 'news', title: 'Заголовок <новости>', text: 'Текст <новости>\nВторой абзац'
    }, 'unsubscribe-token');
    const message = sendMail.mock.calls[0][0];
    expect(message.html).toContain('<strong>Заголовок &lt;новости&gt;</strong>');
    expect(message.html).toContain('Текст &lt;новости&gt;\nВторой абзац');
    expect(message.html.indexOf('Заголовок &lt;новости&gt;')).toBeLessThan(message.html.indexOf('Текст &lt;новости&gt;'));
    expect(message.subject).toBe('Новости');
  });

  it('highlights a new recipe announcement and separates its CTA from the signature', async () => {
    await email.sendNewsletter(
      'user@example.com',
      { type: 'recipe', recipeId: 'omelet', recipeName: 'Омлет', text: 'Новый рецепт уже на платформе' },
      'unsubscribe-token',
      'Анна'
    );
    const recipeNewsletter = sendMail.mock.calls[0][0].html;
    expect(recipeNewsletter).toContain('background-color:#fff4ef;border-left:3px solid #e8400a;');
    expect(recipeNewsletter).toContain('Я добавила новый рецепт: <strong>Омлет</strong>.');
    expect(recipeNewsletter).toContain('margin:18px 0 22px;');
  });

  it('renders the testing invitation in the branded email system', async () => {
    await email.sendTestingInvitation('user@example.com', 'testing token', 'Анна <Иванова>');
    const message = sendMail.mock.calls[0][0];

    expect(message.subject).toBe('Приглашение на тестирование «Умной тарелки»');
    expect(message.html).toContain('Привет, Анна &lt;Иванова&gt;!');
    expect(message.html).toContain('Уже 88 рецептов.');
    expect(message.html).toContain('Соберите минимум 3 разные тарелки');
    expect(message.html).toContain('padding:13px 21px');
    expect(message.html).toContain('/api/unsubscribe?token=testing%20token');
    expect(message.html).toContain('согласились помочь с тестированием проекта');
    expect(message.html).toContain('/cabinet.html?tab=feedback');
  });

  it('sends a branded personal message from the selected mailbox and escapes free text', async () => {
    await email.sendPersonalMessage('user@example.com', {
      sender: 'yulia',
      subject: 'Важная <тема>',
      text: 'Привет, Анна!\nТекст <script>bad()</script>\nВторая строка'
    });
    const message = sendMail.mock.calls[0][0];

    expect(message.from).toBe('"Юлия Воронова" <yulia@voronova.online>');
    expect(message.replyTo).toBe('yulia@voronova.online');
    expect(message.subject).toBe('Важная <тема>');
    expect(message.html).toContain('Важная &lt;тема&gt;');
    expect(message.html).toContain('Привет, Анна!');
    expect(message.html).toContain('Текст &lt;script&gt;bad()&lt;/script&gt;');
    expect(message.html).not.toContain('Здравствуйте');
    expect(message.html).toContain('white-space:pre-wrap');
    expect(appendSentCopy).toHaveBeenCalledWith('yulia', expect.stringContaining('Subject: =?UTF-8?B?'));
    expect(appendSentCopy.mock.calls[0][1]).toContain('Content-Type: multipart/alternative');

    const preview = email.previewPersonalMessage({
      sender: 'hello', subject: 'Проверка', text: 'Привет! Текст'
    });
    expect(preview).toContain('Отдел заботы');
    expect(preview).toContain('Привет! Текст');
    expect(preview).not.toContain('Здравствуйте');

    await email.sendPersonalMessage('user@example.com', {
      sender: 'hello', subject: 'Проверка', text: 'Привет! Текст'
    });
    const helloMessage = sendMail.mock.calls[1][0];
    expect(helloMessage.from).toBe('"Умная тарелка" <hello@voronova.online>');
    expect(helloMessage.replyTo).toBe('hello@voronova.online');
  });
});
