(() => {
    const section = document.getElementById('sec-belgrade-orders');
    if (!section) return;

    const endpoint = '/admin/shop/belgrade/orders';
    const orderingEndpoint = '/admin/shop/belgrade/ordering';
    const orderingStatus = section.querySelector('[data-ordering-status]');
    const orderingToggle = section.querySelector('[data-ordering-toggle]');
    const orderingRefresh = section.querySelector('[data-ordering-refresh]');
    let orderingOpen;
    let orderingSaving = false;

    function showOrdering(result) {
        orderingOpen = result.orderingOpen === true;
        orderingStatus.textContent = result.enabled
            ? (orderingOpen ? 'Приём заказов открыт' : 'Приём заказов закрыт')
            : 'Приём заказов отключён в настройках сервера';
        orderingStatus.dataset.orderingState = orderingOpen ? 'open' : 'closed';
        orderingToggle.textContent = orderingOpen ? 'Закрыть приём заказов' : 'Открыть приём заказов';
        orderingToggle.disabled = !result.enabled;
    }

    async function loadOrdering() {
        if (!orderingToggle || !orderingStatus || orderingSaving || orderingRefresh.disabled) return;
        orderingToggle.disabled = true;
        orderingRefresh.disabled = true;
        try {
            showOrdering(await api(orderingEndpoint));
            orderingRefresh.hidden = true;
        } catch {
            delete orderingStatus.dataset.orderingState;
            orderingStatus.textContent = 'Не удалось загрузить статус приёма заказов.';
            orderingRefresh.hidden = false;
        } finally {
            orderingRefresh.disabled = false;
        }
    }

    orderingToggle?.addEventListener('click', async () => {
        orderingSaving = true;
        orderingToggle.disabled = true;
        try {
            showOrdering(await api(orderingEndpoint, { method: 'PUT', body: { orderingOpen: !orderingOpen } }));
        } catch {
            orderingSaving = false;
            await loadOrdering();
            orderingStatus.textContent += ' · Не удалось сохранить изменение.';
        } finally {
            orderingSaving = false;
        }
    });
    orderingRefresh.addEventListener('click', () => loadOrdering());

    const stockEndpoint = '/admin/shop/belgrade/stock';
    const archive = section.querySelector('[data-order-archive]');
    const archiveFilter = section.querySelector('#belgrade-admin-filter');
    const filters = [...section.querySelectorAll('[data-order-filter]')];
    const refresh = section.querySelector('#belgrade-admin-refresh');
    const message = section.querySelector('#belgrade-admin-message');
    const list = section.querySelector('#belgrade-admin-orders');
    const more = section.querySelector('#belgrade-admin-more');
    const template = section.querySelector('#belgrade-admin-order');
    const rowTemplate = section.querySelector('#belgrade-admin-order-row');
    const emailDialog = document.getElementById('belgrade-order-email-dialog');
    const emailForm = emailDialog.querySelector('form');
    const emailText = emailForm.querySelector('textarea');
    const emailSubject = emailForm.querySelector('#belgrade-order-email-subject');
    const emailError = emailForm.querySelector('[data-email-error]');
    const emailSubmit = emailForm.querySelector('[type="submit"]');
    const emailCancel = emailForm.querySelector('[data-email-cancel]');
    const deleteDialog = document.getElementById('belgrade-order-delete-dialog');
    const deleteForm = deleteDialog.querySelector('form');
    const deleteError = deleteForm.querySelector('[data-delete-error]');
    const deleteSubmit = deleteForm.querySelector('[type="submit"]');
    const deleteCancel = deleteForm.querySelector('[data-delete-cancel]');
    const queue = section.querySelector('#belgrade-kitchen-orders');
    const detail = section.querySelector('[data-order-detail]');
    const back = section.querySelector('[data-order-back]');
    const search = section.querySelector('[data-order-search]');
    const searchEmpty = section.querySelector('[data-order-search-empty]');
    const pendingCount = section.querySelector('[data-order-attention]');
    const feedbackCount = section.querySelector('[data-order-feedback-count]');
    const kitchenTabs = [...section.querySelectorAll('[data-kitchen-tab]')];
    const kitchenPanels = [...section.querySelectorAll('[data-kitchen-panel]')];
    const stock = section.querySelector('#belgrade-admin-stock');
    const stockList = stock?.querySelector('[data-stock-list]');
    const stockMessage = stock?.querySelector('[data-stock-status]');
    const stockRefresh = stock?.querySelector('[data-stock-refresh]');
    const stockTemplate = stock?.querySelector('[data-stock-row]');
    const productManagement = section.querySelector('[data-product-management]');
    const productEndpoint = '/admin/shop/belgrade/products';
    const money = new Intl.NumberFormat('ru-RU');
    const createdAt = new Intl.DateTimeFormat('ru-RU', {
        dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Belgrade'
    });
    const belgradeDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Belgrade' });
    const orderDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
    const statuses = {
        pending_confirmation: 'Ожидает подтверждения', confirmed: 'Подтверждён',
        completed: 'Выдан', cancelled: 'Отменён'
    };
    const productNames = {
        'cutlets-chickpea-mushroom-dill': 'Нутовые котлеты с грибами',
        'chickpea-sweet-potato-cutlets': 'Котлеты из нута и батата',
        'red-lentil-cutlets': 'Котлеты из красной чечевицы',
        'cutlets-green-lentils-rice': 'Котлеты из зелёной чечевицы с рисом',
        'red-lentil-falafel': 'Фалафель из красной чечевицы',
        'cutlets-chicken-red-lentils': 'Куриные котлеты с красной чечевицей'
    };
    const productName = item => item.productNames?.ru ?? productNames[item.productId] ?? item.productId;
    const feedbackDrafts = {
        ru: (name, hasCutlets, telegram = false) => ({
            subject: hasCutlets ? 'Как вам котлеты?' : 'Как вам заказ из моей кухни?',
            text: `Здравствуйте, ${name}! Это Юлия из Кухни Юлии Вороновой.\n\n` +
                (hasCutlets ? 'Удалось уже попробовать котлеты?' : 'Удалось уже попробовать заказ?') +
                ' Как вам вкус? Что бы вы хотели изменить или увидеть в меню?\n\n' +
                (telegram ? 'Нажмите «Ответить Юлии» под сообщением. ' : 'Можно просто ответить на это письмо. ') + 'Буду рада даже паре слов!\n\nЮлия'
        }),
        'sr-Latn': (name, hasCutlets, telegram = false) => ({
            subject: hasCutlets ? 'Kako su vam se dopale ćufte?' : 'Kako vam se dopala porudžbina?',
            text: `Zdravo, ${name}! Ovde Julija iz Kuhinje Julije Voronove.\n\n` +
                (hasCutlets ? 'Da li ste već probali ćufte?' : 'Da li ste već probali hranu iz porudžbine?') +
                ' Kako vam se dopao ukus? Šta biste promenili ili voleli da vidite na meniju?\n\n' +
                (telegram ? 'Kliknite na „Odgovorite Juliji“ ispod poruke. ' : 'Možete jednostavno da odgovorite na ovaj mejl. ') + 'Znači mi i par reči!\n\nJulija'
        }),
        en: (name, hasCutlets, telegram = false) => ({
            subject: hasCutlets ? 'How did you like the cutlets?' : 'How did you like your order?',
            text: `Hi ${name}, it’s Yulia from Yulia Voronova’s Kitchen.\n\n` +
                (hasCutlets ? 'Have you had a chance to try the cutlets? How did they taste?' :
                    'Have you had a chance to try your order? How did it taste?') +
                ' Is there anything you’d change or like to see on the menu?\n\n' +
                (telegram ? 'Tap “Reply to Yulia” below. ' : 'Just reply to this email. ') + 'I’d love to hear from you, even if it’s only a few words!\n\nYulia'
        })
    };
    const contactChannels = { whatsapp: 'WhatsApp', viber: 'Viber', telegram: 'Telegram' };
    const errors = {
        ORDER_CHANGED: 'Заказ изменился. Обновите список.',
        INVALID_STATUS: 'Действие недоступно для этого статуса. Обновите список.',
        PRODUCT_FULFILLMENT_UNAVAILABLE: 'Для одного из товаров отключён этот способ получения. Согласуйте дальнейшие действия с покупателем.',
        DELIVERY_FEE_REQUIRED: 'Укажите согласованную стоимость доставки.',
        DELIVERY_OFFER_REQUIRED: 'Сначала отправьте покупателю предложение по стоимости доставки.',
        DELIVERY_AGREEMENT_REQUIRED: 'Отметьте, что покупатель согласился с предложенной суммой.',
        ADDRESS_REVIEW_REQUIRED: 'Проверьте адрес в истории доставок. Нужен один точный адрес из реестра.',
        SCHEDULE_REQUIRED: 'Проверьте дату и время получения.',
        DELIVERY_DATES_UNAVAILABLE: 'Заказ уже изменился. Обновите его перед отправкой дат.',
        TODAY_DELIVERY_CLOSED: 'На сегодня время доставки закончилось. Предложите даты с завтра.',
        DELIVERY_DATE_AND_PREFERENCE_REQUIRED: 'Дождитесь, пока покупатель выберет дату и половину дня.',
        BUYER_SCHEDULE_CONFIRMATION_REQUIRED: 'Дождитесь подтверждения времени покупателем или примите его предложение.',
        DELIVERY_DATE_CHANGED: 'Дата доставки уже согласована. Обновите заказ.',
        SCHEDULE_WINDOW_REQUIRED: 'Укажите время окончания позже начала интервала.',
        SCHEDULE_DUPLICATE_WINDOW: 'Укажите разные интервалы доставки.',
        SCHEDULE_OUTSIDE_DELIVERY_HOURS: 'Укажите время в пределах часов доставки по Белграду.',
        SCHEDULE_OUTSIDE_DELIVERY_PREFERENCE: 'Укажите интервал в пределах половины дня, выбранной покупателем.',
        SCHEDULE_NOTIFICATION_NOT_QUEUED: 'Уведомление не поставлено в очередь. Попробуйте отправить предложение ещё раз.',
        SCHEDULE_IN_PAST: 'Выберите время в будущем по Белграду.',
        SCHEDULE_UNAVAILABLE: 'Это время больше нельзя подтвердить. Обновите заказ.'
    };
    let api;
    const gifts = window.setupAdminDiscounts(section, (...args) => api(...args));
    let next = null;
    let loadVersion = 0;
    let filter = '';
    let entries = [];
    let selected;
    let emailTarget;
    let deleteTarget;
    const requested = new URLSearchParams(location.search).get('order');
    const linkedOrder = /^[1-9][0-9]{0,17}$/.test(requested ?? '') ? requested : null;
    let orderToOpen = linkedOrder;

    const formatPrice = price => money.format(price) + ' RSD';

    // Group only completed orders, by creation month in Belgrade. Never retain buyer fields.
    const sales = section.querySelector('#belgrade-sales');
    const monthPicker = sales?.querySelector('select');
    const salesRefresh = sales?.querySelector('button');
    const salesMessage = sales?.querySelector('[role="status"]');
    const salesReport = sales?.querySelector('[data-sales-report]');
    let salesVersion = 0;
    let periods = new Map();

    function countSale(totals, order) {
        totals.orders++;
        totals.goods += order.subtotalRsd;
        totals.shipping += order.deliveryFeeRsd ?? 0;
        totals.discount += order.goodsDiscountRsd ?? 0;
        if (order.fulfillment === 'delivery') totals.deliveries++;
        for (const item of order.items) {
            const row = totals.products.get(item.productId) ?? { name: productName(item), packs: 0 };
            row.packs += item.quantity;
            totals.packs += item.quantity;
            totals.products.set(item.productId, row);
        }
    }

    function renderSales() {
        const totals = periods.get(monthPicker.value);
        salesReport.hidden = !totals;
        salesMessage.textContent = totals ? '' : 'Пока нет выданных заказов за этот период.';
        if (!totals) return;
        const values = {
            orders: totals.orders, packs: totals.packs, goods: formatPrice(totals.goods),
            average: formatPrice(Math.round(totals.goods / totals.orders)),
            discount: formatPrice(totals.discount), shipping: formatPrice(totals.shipping),
            delivery: totals.deliveries, pickup: totals.orders - totals.deliveries
        };
        for (const [key, value] of Object.entries(values)) {
            sales.querySelector('[data-sales="' + key + '"]').textContent = value;
        }
        const products = [...totals.products.values()].sort((a, b) => b.packs - a.packs);
        sales.querySelector('ol').replaceChildren(...products.map(product => {
            const row = document.createElement('li');
            const name = document.createElement('span');
            const packs = document.createElement('strong');
            const bar = document.createElement('progress');
            name.textContent = product.name;
            packs.textContent = product.packs + ' уп.';
            bar.setAttribute('aria-hidden', 'true');
            bar.max = products[0].packs;
            bar.value = product.packs;
            row.append(name, packs, bar);
            return row;
        }));
    }

    async function loadSales() {
        const version = ++salesVersion;
        salesMessage.textContent = 'Считаем продажи…';
        salesReport.hidden = true;
        salesRefresh.disabled = monthPicker.disabled = true;
        const selectedMonth = monthPicker.value;
        periods = new Map();
        const seen = new Set();
        try {
            let cursor;
            do {
                const query = new URLSearchParams({ status: 'completed' });
                if (cursor) query.set('before', cursor);
                const page = await api(endpoint + '?' + query);
                if (version !== salesVersion) return;
                if (!page || (page.next && cursor && BigInt(page.next) >= BigInt(cursor))) throw Error('Invalid page');
                for (const order of page.orders) {
                    if (order.status !== 'completed' || seen.has(order.orderNumber)) continue;
                    seen.add(order.orderNumber);
                    const month = belgradeDate.format(new Date(order.createdAt)).slice(0, 7);
                    for (const key of ['all', month]) {
                        if (!periods.has(key)) periods.set(key, { orders: 0, packs: 0, goods: 0,
                            shipping: 0, discount: 0, deliveries: 0, products: new Map() });
                        countSale(periods.get(key), order);
                    }
                }
                cursor = page.next;
            } while (cursor);
            const current = belgradeDate.format(new Date()).slice(0, 7);
            const months = new Set([current, ...periods.keys()]);
            months.delete('all');
            const label = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' });
            monthPicker.replaceChildren(new Option('За всё время', 'all'), ...[...months].sort().reverse()
                .map(month => new Option(label.format(new Date(month + '-01T00:00:00Z')), month)));
            monthPicker.value = months.has(selectedMonth) ? selectedMonth : 'all';
            monthPicker.disabled = false;
            renderSales();
        } catch {
            if (version === salesVersion) {
                periods.clear();
                salesMessage.textContent = 'Не удалось загрузить все продажи. Нажмите «Обновить».';
            }
        } finally {
            if (version === salesVersion) salesRefresh.disabled = false;
        }
    }

    monthPicker?.addEventListener('change', renderSales);
    salesRefresh?.addEventListener('click', loadSales);

    const feedbackChannel = emailForm.querySelector('#kitchen-feedback-channel');
    function renderEmailForm() {
        const { order, feedback, drafts, channel } = emailTarget;
        const manual = channel === 'manual';
        const telegram = channel === 'telegram';
        emailDialog.querySelector('[data-email-recipient]').textContent = manual
            ? 'Снимем напоминание по этому заказу. Покупателю ничего не отправим.'
            : telegram ? 'Telegram через бота · ' + order.customerName + '. Под сообщением будет кнопка для ответа Юлии.'
                : 'Кому: ' + order.email;
        emailForm.querySelector('[data-email-subject-field]').hidden = emailSubject.disabled = !feedback || channel !== 'email';
        emailText.closest('.adm-modal-field').hidden = emailText.disabled = manual;
        emailText.maxLength = telegram ? 4096 : 6000;
        emailText.value = drafts[channel] ?? '';
        emailForm.querySelector('label[for="belgrade-order-email-text"]').textContent =
            telegram ? 'Сообщение в Telegram' : 'Текст письма от Кухни';
        emailSubmit.textContent = manual ? 'Снять напоминание' : telegram ? 'Отправить в Telegram' : 'Отправить письмо';
        emailError.textContent = '';
    }

    feedbackChannel.addEventListener('change', () => {
        emailTarget.drafts[emailTarget.channel] = emailText.value;
        emailTarget.channel = feedbackChannel.value;
        renderEmailForm();
    });

    function openOrderEmail(order, status, feedback = false) {
        const drafts = {};
        emailTarget = { order, orderNumber: order.orderNumber, status, feedback, drafts, channel: 'email' };
        emailDialog.querySelector('[data-email-purpose]').textContent = feedback ? 'Запрос отзыва по заказу' : 'Письмо по заказу';
        emailDialog.querySelector('[data-email-order]').textContent = '№' + (order.publicCode ?? order.orderNumber);
        emailForm.reset();
        emailForm.querySelector('[data-feedback-field]').hidden = !feedback;
        if (feedback) {
            const option = feedbackChannel.querySelector('[value="telegram"]');
            option.disabled = !order.feedbackTelegramAvailable;
            option.textContent = order.feedbackTelegramAvailable ? 'Telegram' :
                order.telegramLinked ? 'Telegram недоступен' : 'Telegram не привязан к заказу';
            const makeDraft = feedbackDrafts[order.locale] ?? feedbackDrafts.ru;
            const args = [order.customerName.trim(), order.items.some(item => item.productId.includes('cutlets'))];
            const draft = makeDraft(...args);
            emailSubject.value = draft.subject;
            drafts.email = draft.text;
            drafts.telegram = makeDraft(...args, true).text;
        }
        renderEmailForm();
        emailDialog.showModal();
    }

    emailCancel.addEventListener('click', () => emailDialog.close());
    emailDialog.addEventListener('cancel', event => {
        if (emailSubmit.disabled) event.preventDefault();
    });
    emailForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (emailSubmit.disabled || !emailTarget) return;
        const text = emailText.value.trim();
        const { orderNumber, status, feedback, channel } = emailTarget;
        if (channel !== 'manual' && !text) {
            emailError.textContent = 'Введите текст сообщения.';
            emailText.focus();
            return;
        }
        const subject = emailSubject.value.trim();
        if (feedback && channel === 'email' && !subject) {
            emailError.textContent = 'Введите тему письма.';
            emailSubject.focus();
            return;
        }
        emailError.textContent = '';
        feedbackChannel.disabled = emailSubmit.disabled = emailCancel.disabled = emailText.readOnly = emailSubject.readOnly = true;
        const submitLabel = emailSubmit.textContent;
        emailSubmit.textContent = channel === 'manual' ? 'Сохраняем…' : 'Отправляем…';
        try {
            const result = await api(endpoint + '/' + orderNumber + (feedback ? '/feedback-' + channel : '/email'),
                { method: 'POST', body: channel === 'manual' ? {} : feedback && channel === 'email' ? { text, subject } : { text } });
            if (channel === 'email' ? !result?.email : result?.feedbackOtherChannel !== channel) throw new Error('ORDER_EMAIL_SEND_FAILED');
            emailDialog.close();
            const notice = channel === 'manual' ? 'Напоминание снято. Сообщение не отправлялось.'
                : channel === 'telegram' ? 'Запрос отзыва отправлен в Telegram.' : 'Письмо отправлено на ' + result.email + '.';
            if (feedback) {
                const entry = entries.find(({ order }) => order.orderNumber === orderNumber);
                if (entry) {
                    entry.order.feedbackEmailDue = false;
                    Object.assign(entry.order, result);
                    if (entry.card) showFeedbackStatus(entry.card, entry.order);
                }
                await loadPage(false, notice);
            } else {
                status.textContent = notice;
            }
        } catch (error) {
            emailError.textContent = {
                ORDER_NOT_FOUND: 'Заказ не найден. Обновите список заказов.',
                INVALID_ORDER_EMAIL: 'В заказе указан некорректный email.',
                INVALID_EMAIL_SUBJECT: 'Введите тему письма одной строкой.',
                FEEDBACK_TELEGRAM_UNAVAILABLE: 'Telegram недоступен для этого заказа.',
                FEEDBACK_TELEGRAM_FAILED: 'Не удалось подтвердить отправку в Telegram. Напоминание осталось.',
                FEEDBACK_EMAIL_ALREADY_SENT: 'По этому заказу запрос отзыва уже отправили.',
                FEEDBACK_EMAIL_NOT_DUE: 'Запрос отзыва станет доступен через семь дней после выдачи заказа.',
                403: 'Для отправки письма нужны права администратора.',
                429: 'Достигнут лимит отправки. Попробуйте позже.'
            }[error.message] ?? (channel === 'manual' ? 'Не удалось подтвердить снятие напоминания.' : 'Не удалось подтвердить отправку сообщения.');
        } finally {
            feedbackChannel.disabled = emailSubmit.disabled = emailCancel.disabled = emailText.readOnly = emailSubject.readOnly = false;
            emailSubmit.textContent = submitLabel;
        }
    });

    deleteCancel.addEventListener('click', () => deleteDialog.close());
    deleteDialog.addEventListener('cancel', event => {
        if (deleteSubmit.disabled) event.preventDefault();
    });
    deleteForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (!deleteDialog.open || deleteSubmit.disabled || !deleteTarget) return;
        const { id, version, reference } = deleteTarget;
        deleteError.textContent = '';
        deleteSubmit.disabled = deleteCancel.disabled = true;
        deleteSubmit.textContent = 'Удаляем…';
        try {
            const result = await api(endpoint + '/' + encodeURIComponent(id), { method: 'DELETE', body: { version } });
            if (!result?.deleted) throw new Error('ORDER_DELETE_FAILED');
        } catch (error) {
            deleteError.textContent = {
                ORDER_NOT_FOUND: 'Заказ не найден. Обновите список заказов.',
                ORDER_CHANGED: errors.ORDER_CHANGED,
                403: 'Для удаления заказа нужны права администратора.'
            }[error.message] ?? 'Не удалось удалить заказ. Попробуйте ещё раз.';
            return;
        } finally {
            deleteSubmit.disabled = deleteCancel.disabled = false;
            deleteSubmit.textContent = 'Удалить заказ';
        }

        deleteDialog.close();
        if (orderToOpen === id) orderToOpen = null;
        const url = new URL(location.href);
        if (url.searchParams.get('order') === id) {
            url.searchParams.delete('order');
            history.replaceState(history.state, '', url);
        }
        entries = entries.filter(({ order }) => order.orderNumber !== id);
        if (selected?.order.orderNumber === id) showOrder(undefined);
        renderQueue();
        message.focus({ preventScroll: true });
        await loadPage(false, 'Заказ №' + reference + ' удалён.');
    });

    function statusLabel(order, compact = false) {
        if (order.status === 'confirmed' && order.deliveryDispatchedAt) return 'Передан в доставку';
        if (order.status !== 'pending_confirmation') return statuses[order.status];
        const scheduleStatus = {
            pending: ['Ждём ответ', 'Ожидаем ответа покупателя'],
            awaiting_buyer_time: ['Ждём время', 'Ждём время от покупателя'],
            buyer_proposed: ['Предложено время', 'Покупатель предложил новое время']
        }[order.scheduleOffer?.state];
        if (scheduleStatus) return scheduleStatus[compact ? 0 : 1];
        if (order.deliveryFeeSource === 'manual') {
            if (Number.isInteger(order.deliveryOfferRsd)) {
                return compact ? 'Ждём согласие' : 'Ожидает согласия на доставку';
            }
            return compact ? 'Рассчитать доставку' : 'Нужно рассчитать доставку';
        }
        return compact ? 'На подтверждение' : statuses[order.status];
    }

    function scheduleLabel(order) {
        if (!order.fulfillmentDate) return order.status === 'cancelled' ? '' : 'Время не назначено';
        const date = order.fulfillmentDate === belgradeDate.format()
            ? 'Сегодня' : orderDate.format(new Date(order.fulfillmentDate + 'T00:00:00Z'));
        if (!order.fulfillmentTime) return date;
        const end = order.fulfillmentTimeEnd ? '–' + order.fulfillmentTimeEnd : '';
        return date + ', ' + order.fulfillmentTime + end;
    }

    function renderOrderRow(order) {
        const row = rowTemplate.content.firstElementChild.cloneNode(true);
        const button = row.firstElementChild;
        const reference = order.publicCode ?? order.orderNumber;
        const label = button.querySelector('[data-row-status]');
        const schedule = button.querySelector('[data-row-schedule]');
        button.querySelector('[data-row-ref]').textContent = '· №' + reference;
        button.querySelector('[data-row-name]').textContent = order.customerName;
        label.textContent = statusLabel(order, true);
        label.dataset.orderState = order.status;
        button.querySelector('[data-row-fulfillment]').textContent = order.fulfillment === 'delivery'
            ? ['Доставка', order.deliveryZoneName].filter(Boolean).join(' · ') : 'Самовывоз';
        button.querySelector('[data-row-total]').textContent = formatPrice(order.subtotalRsd + (order.deliveryFeeRsd ?? 0));
        if (order.deliveryFeeRsd === null && order.fulfillment === 'delivery') {
            button.querySelector('[data-row-total]').textContent += ' + доставка';
        }
        schedule.textContent = scheduleLabel(order);
        schedule.hidden = !schedule.textContent;
        if (order.courierReportedAt && order.status === 'confirmed') {
            schedule.textContent = [schedule.textContent, 'Курьер сообщил о вручении'].filter(Boolean).join(' · ');
            schedule.hidden = false;
        }
        if (order.feedbackEmailDue && filter !== 'feedback') {
            schedule.textContent = [schedule.textContent, 'Пора запросить отзыв'].filter(Boolean).join(' · ');
            schedule.hidden = false;
        }
        const entry = { order, row };
        button.addEventListener('click', () => {
            showOrder(entry, true);
            if (back.getClientRects().length) back.scrollIntoView({ block: 'start' });
            detail.querySelector('[data-order-title]').focus({ preventScroll: true });
        });
        return entry;
    }

    function showOrder(entry, open = false) {
        if (selected !== entry) {
            selected?.row.firstElementChild.removeAttribute('aria-current');
            selected = entry;
            if (entry) {
                entry.row.firstElementChild.setAttribute('aria-current', 'true');
                entry.card ??= renderOrder(entry.order);
                detail.replaceChildren(entry.card);
            } else {
                detail.replaceChildren();
            }
        }
        if (open) queue.dataset.orderScreen = 'detail';
        if (!entry) queue.dataset.orderScreen = 'list';
        back.hidden = queue.dataset.orderScreen !== 'detail';
    }

    function renderQueue(preferredNumber = selected?.order.orderNumber) {
        const query = search.value.trim().replace(/^№\s*/, '').toLocaleLowerCase('ru');
        const visible = entries.filter(({ order }) => [order.customerName, order.publicCode, order.orderNumber]
            .some(value => String(value ?? '').toLocaleLowerCase('ru').includes(query)));
        list.replaceChildren(...visible.map(({ row }) => row));
        showOrder(visible.find(({ order }) => order.orderNumber === preferredNumber) ?? visible[0]);
        searchEmpty.hidden = !query || !!visible.length;
        searchEmpty.textContent = next ? 'Среди загруженных заказов совпадений нет. Можно загрузить ещё.' :
            'Среди загруженных заказов совпадений нет.';
    }

    function showFeedbackStatus(article, order) {
        article.querySelector('[data-order-feedback-email]').hidden = !order.feedbackEmailDue;
        const sent = article.querySelector('[data-order-feedback-sent]');
        sent.hidden = !order.feedbackEmailSentAt && !order.feedbackOtherAt;
        if (order.feedbackOtherAt) {
            sent.textContent = (order.feedbackOtherChannel === 'manual' ? 'Уже спросил вручную' : 'Запрос отзыва отправлен в Telegram')
                + ' · ' + createdAt.format(new Date(order.feedbackOtherAt));
        } else if (order.feedbackEmailSentAt) {
            sent.textContent = 'Запрос отзыва отправлен · ' + createdAt.format(new Date(order.feedbackEmailSentAt));
        }
    }

    async function refreshAttention(fetchApi = api) {
        const count = document.getElementById('dashboard-belgrade-orders-count');
        const note = document.getElementById('dashboard-belgrade-orders-note');
        const badge = document.getElementById('belgrade-orders-badge');
        if (!count || !badge || !fetchApi) return;
        try {
            const data = await fetchApi(endpoint + '/attention');
            if (!Number.isInteger(data?.pending)) return;
            const feedback = data.feedback ?? 0;
            const total = data.pending + feedback;
            count.textContent = badge.textContent = money.format(total);
            note.textContent = feedback ? `На подтверждение — ${money.format(data.pending)} · Запросить отзыв — ${money.format(feedback)}` :
                'Ожидают подтверждения';
            badge.style.display = total > 0 ? 'inline' : 'none';
            pendingCount.textContent = money.format(data.pending);
            pendingCount.hidden = data.pending === 0;
            feedbackCount.textContent = money.format(feedback);
            feedbackCount.hidden = feedback === 0;
        } catch {
            count.textContent = '—';
        }
    }

    function renderStockRow(product) {
        const form = stockTemplate.content.firstElementChild.cloneNode(true);
        const name = productNames[product.id] ?? product.id;
        const input = form.elements.stockPacks;
        const save = form.querySelector('button');
        let expectedStockPacks = product.stockPacks;
        form.querySelector('[data-stock-name]').textContent = name;
        input.value = expectedStockPacks;
        form.addEventListener('submit', async event => {
            event.preventDefault();
            input.disabled = save.disabled = true;
            stockMessage.textContent = 'Сохраняем…';
            try {
                const result = await api(stockEndpoint + '/' + encodeURIComponent(product.id), {
                    method: 'PUT', body: { stockPacks: input.valueAsNumber, expectedStockPacks }
                });
                if (!result) throw new Error('SESSION_REQUIRED');
                input.value = expectedStockPacks = result.stockPacks;
                stockMessage.textContent = name + ' · остаток сохранён.';
            } catch (error) {
                if (error.message === 'STOCK_CHANGED') {
                    await loadStock('Остаток изменился. Проверьте актуальное количество и попробуйте снова.');
                } else stockMessage.textContent = 'Не удалось сохранить остаток.';
            } finally {
                input.disabled = save.disabled = false;
            }
        });
        return form;
    }

    async function loadStock(notice = '') {
        if (!api || stockRefresh.disabled) return;
        stockRefresh.disabled = true;
        stockMessage.textContent = 'Загружаем остатки…';
        try {
            const data = await api(stockEndpoint);
            if (!data) throw new Error('SESSION_REQUIRED');
            stockList.replaceChildren(...data.products.map(renderStockRow));
            stockMessage.textContent = notice;
        } catch {
            stockMessage.textContent = 'Не удалось загрузить остатки.';
        } finally {
            stockRefresh.disabled = false;
        }
    }

    async function loadProducts(notice = '') {
        const message = productManagement.querySelector('[data-product-status]');
        const list = productManagement.querySelector('[data-product-list]');
        message.textContent = 'Загрузка…';
        try {
            const { products } = await api(productEndpoint);
            list.replaceChildren(...products.map(renderProductEditor));
            message.textContent = notice;
        } catch {
            message.textContent = 'Не удалось загрузить товары.';
        }
    }

    function renderProductEditor(product) {
        const editor = productManagement.querySelector('[data-product-editor]').content.firstElementChild.cloneNode(true);
        const form = editor.querySelector('form');
        const { priceRsd, pieces, weightGrams, photo, published, orderable, pickupAllowed, deliveryAllowed } = form.elements;
        editor.querySelector('h3').textContent = product.details.texts.ru.name;
        editor.querySelector('[data-product-sales]').textContent =
            'Выполненные заказы · ' + product.fulfilledOrders + '. Продано упаковок · ' + product.fulfilledPacks + '.';
        priceRsd.value = product.priceRsd;
        pieces.value = product.details.pieces;
        weightGrams.value = product.details.weightGrams;
        photo.value = product.details.photo;
        const switches = { published, orderable, pickupAllowed, deliveryAllowed };
        for (const [key, input] of Object.entries(switches)) input.checked = product[key];
        const fields = editor.querySelector('[data-product-languages]');
        const languageTemplate = productManagement.querySelector('[data-product-language]');
        for (const [locale, title] of Object.entries({ ru: 'Русский', 'sr-Latn': 'Srpski', en: 'English' })) {
            const fieldset = languageTemplate.content.firstElementChild.cloneNode(true);
            fieldset.dataset.locale = locale;
            fieldset.querySelector('legend').textContent = title;
            for (const field of fieldset.querySelectorAll('[data-product-field]')) {
                field.value = product.details.texts[locale][field.dataset.productField];
            }
            fields.append(fieldset);
        }
        published.addEventListener('change', () => { if (!published.checked) orderable.checked = false; });
        form.addEventListener('submit', async event => {
            event.preventDefault();
            if (published.checked && !product.published && !window.confirm('Показать товар в публичном каталоге?')) return;
            if (orderable.checked && !product.orderable && !window.confirm('Подтверждены условия продажи, хранения и выбранных способов получения?')) return;
            if (deliveryAllowed.checked && !product.deliveryAllowed && !window.confirm('Подтверждены условия безопасной перевозки товара?')) return;
            const button = form.querySelector('button');
            const message = productManagement.querySelector('[data-product-status]');
            const texts = Object.fromEntries([...fields.children].map(row => [row.dataset.locale,
                Object.fromEntries([...row.querySelectorAll('[data-product-field]')].map(input => [
                    input.dataset.productField, input.value.trim()
                ]))]));
            button.disabled = true;
            try {
                await api(productEndpoint + '/' + product.id, { method: 'PUT', body: {
                    revision: product.revision, priceRsd: priceRsd.valueAsNumber,
                    ...Object.fromEntries(Object.entries(switches).map(([key, input]) => [key, input.checked])),
                    details: { pieces: pieces.valueAsNumber, weightGrams: weightGrams.valueAsNumber, photo: photo.value, texts }
                } });
                await loadProducts('Товар сохранён.');
            } catch (error) {
                message.textContent = {
                    INVALID_PRODUCT_SETTINGS: 'Проверьте тексты, публикацию и способы получения.',
                    PRODUCT_SETTINGS_CHANGED: 'Товар изменился. Закройте и вновь откройте раздел, чтобы загрузить свежие данные.'
                }[error.message] ?? 'Не удалось сохранить товар.';
            } finally {
                button.disabled = false;
            }
        });
        return editor;
    }

    function renderOrder(order) {
        const article = template.content.firstElementChild.cloneNode(true);
        const reference = order.publicCode ?? order.orderNumber;
        const manual = order.deliveryFeeSource === 'manual' && order.status === 'pending_confirmation';
        const hasOffer = manual && Number.isInteger(order.deliveryOfferRsd);
        article.querySelector('[data-order-title]').textContent = '№' + reference;
        const label = article.querySelector('[data-order-status-label]');
        label.textContent = statusLabel(order);
        label.dataset.orderState = order.status;
        article.querySelector('[data-order-name]').textContent = order.customerName;
        article.querySelector('[data-order-created]').textContent = 'Создан ' + createdAt.format(new Date(order.createdAt));
        const phone = article.querySelector('[data-order-phone]');
        phone.href = 'tel:' + order.phone;
        article.querySelector('[data-order-contact-phone]').textContent = order.phone;
        const email = article.querySelector('[data-order-email]');
        email.disabled = !order.email;
        email.addEventListener('click', () => openOrderEmail(order, article.querySelector('[data-order-email-status]')));
        article.querySelector('[data-gift]').addEventListener('click', () => gifts.open(order));
        article.querySelector('[data-order-feedback-email]').addEventListener('click', () => openOrderEmail(order, null, true));
        showFeedbackStatus(article, order);
        article.querySelector('[data-order-contact-email]').textContent = order.email;
        const preferredContact = contactChannels[order.contactChannel];
        if (preferredContact) {
            const contact = article.querySelector('[data-order-contact-channel]');
            contact.textContent = 'Предпочитает ' + preferredContact + (order.contactHandle ? ' · ' + order.contactHandle : '');
            contact.hidden = false;
        }
        if (order.trackingUrl) {
            const tracking = article.querySelector('[data-order-tracking]');
            const field = tracking.querySelector('[data-order-link]');
            tracking.querySelector('[data-order-open]').href = order.trackingUrl;
            tracking.hidden = false;
            tracking.querySelector('[data-order-copy]').addEventListener('click', async () => {
                try {
                    await navigator.clipboard.writeText(order.trackingUrl);
                    tracking.querySelector('[data-order-copy-status]').textContent = 'Ссылка скопирована.';
                } catch {
                    field.parentElement.hidden = false;
                    field.value = order.trackingUrl;
                    field.select();
                }
            });
        }
        if (order.contactChannel === 'whatsapp' && /^\+[1-9]\d{6,14}$/.test(order.phone)) {
            const whatsapp = article.querySelector('[data-order-whatsapp]');
            const label = { ru: 'Заказ №', 'sr-Latn': 'Porudžbina br. ', en: 'Order #' }[order.locale] ?? 'Заказ №';
            const message = [label + reference, order.trackingUrl].filter(Boolean).join('\n');
            whatsapp.href = 'https://wa.me/' + order.phone.slice(1) + '?text=' + encodeURIComponent(message);
            whatsapp.hidden = false;
        }
        const enteredTelegram = order.contactChannel === 'telegram' && order.contactHandle?.replace(/^@/, '');
        const telegramUsername = /^[A-Za-z0-9_]{1,32}$/.test(enteredTelegram || '') ? enteredTelegram : order.telegramUsername;
        if (/^[A-Za-z0-9_]{1,32}$/.test(telegramUsername ?? '')) {
            const telegram = article.querySelector('[data-order-telegram]');
            telegram.href = 'https://t.me/' + telegramUsername;
            telegram.hidden = false;
        } else if (order.telegramLinked) {
            article.querySelector('[data-order-telegram-linked]').hidden = false;
        }
        const delivery = order.fulfillment === 'delivery';
        if (order.buyerCancellation) {
            const cancellation = article.querySelector('[data-order-cancellation]');
            const { reason } = order.buyerCancellation;
            cancellation.textContent = reason ? 'Покупатель отменил заказ. Причина: ' + reason : 'Покупатель отменил заказ';
            cancellation.hidden = false;
        }
        article.querySelector('[data-order-fulfillment]').textContent = delivery ? 'Доставка' : 'Самовывоз';
        const schedule = article.querySelector('[data-order-schedule]');
        schedule.textContent = scheduleLabel(order);
        schedule.hidden = !schedule.textContent;
        if (delivery) {
            const address = article.querySelector('[data-order-address]');
            const zone = order.deliveryZoneName ||
                (order.deliveryFeeSource === 'manual' ? 'По согласованию' : '');
            address.textContent = [order.address, zone].filter(Boolean).join(' · ');
            address.hidden = !address.textContent;
        }
        const hours = order.deliveryHours;
        if (hours && order.status === 'pending_confirmation' &&
            (order.deliveryDateRequired || order.deliveryPreference || order.canChooseDeliveryPreference)) {
            const preference = article.querySelector('[data-order-delivery-preference]');
            const labels = { first: `${hours.start}–${hours.split}`, second: `${hours.split}–${hours.end}`, any: 'любое время' };
            preference.hidden = false;
            const date = value => value.split('-').reverse().join('.');
            if (order.deliveryDateRequired && order.canOfferDeliveryDates) {
                preference.textContent = order.offeredDeliveryDates.length
                    ? 'Предложенные даты · ' + order.offeredDeliveryDates.map(date).join(', ')
                    : 'Предложите покупателю даты доставки.';
            } else {
                preference.textContent = [
                    order.deliveryDate ? 'Дата доставки · ' + date(order.deliveryDate) : '',
                    order.deliveryPreference ? 'Покупателю удобно · ' + labels[order.deliveryPreference] : 'Ждём выбора половины дня'
                ].filter(Boolean).join(' · ');
            }
        }
        if (delivery) {
            const fee = article.querySelector('[data-order-delivery-price]');
            fee.hidden = false;
            fee.querySelector('dd').textContent = order.deliveryFeeRsd === null
                ? 'Уточняется' : formatPrice(order.deliveryFeeRsd);
        }
        if (delivery && order.deliveryFeeRsd === null) {
            article.querySelector('[data-order-total-label]').textContent = 'Товары';
        }
        article.querySelector('[data-order-total]').textContent = formatPrice(order.subtotalRsd + (order.deliveryFeeRsd ?? 0));
        if (order.goodsDiscountRsd) {
            const discount = article.querySelector('[data-order-discount]');
            discount.hidden = false;
            if (order.promoLabel) discount.querySelector('dt').textContent = order.promoLabel;
            discount.querySelector('dd').textContent = formatPrice(order.goodsDiscountRsd);
            if (order.personalDiscountRsd) {
                discount.querySelector('dd').textContent += ' · персональная ' + formatPrice(order.personalDiscountRsd);
            }
        }
        if (hasOffer) {
            const offer = article.querySelector('[data-order-delivery-offer]');
            offer.hidden = false;
            offer.textContent = 'Предложено покупателю: доставка ' + formatPrice(order.deliveryOfferRsd) +
                ' · итог ' + formatPrice(order.subtotalRsd + order.deliveryOfferRsd);
        }
        if (order.status === 'pending_confirmation') renderScheduleOffer(article, order.scheduleOffer);
        const items = article.querySelector('[data-order-items]');
        for (const item of order.items) {
            const row = document.createElement('li');
            const product = document.createElement('span');
            product.textContent = productName(item);
            if (item.reservedPacks && order.status !== 'cancelled') {
                const reserve = document.createElement('small');
                reserve.className = 'belgrade-order-meta';
                reserve.textContent = 'Из наличия: ' + item.reservedPacks;
                product.append(document.createElement('br'), reserve);
            }
            const price = document.createElement('span');
            price.className = 'belgrade-order-price';
            price.textContent = item.quantity + ' × ' + formatPrice(item.unitPriceRsd);
            row.append(product, price);
            items.append(row);
        }

        renderAddressHistory(article, order);
        renderCourierControls(article, order);
        article.querySelector('[data-order-delete]').addEventListener('click', () => {
            deleteTarget = { id: order.orderNumber, version: order.version, reference };
            deleteDialog.querySelector('[data-delete-order]').textContent = '№' + reference;
            deleteError.textContent = '';
            deleteDialog.showModal();
        });
        const form = article.querySelector('[data-order-actions]');
        if (!['pending_confirmation', 'confirmed'].includes(order.status)) {
            form.remove();
            return article;
        }
        const pendingDelivery = delivery && order.status === 'pending_confirmation';
        if (pendingDelivery) article.querySelector('.belgrade-order-delivery').after(form);
        else article.querySelector('[data-courier-controls]').before(form);
        if (order.status === 'confirmed') {
            const fields = form.querySelector('[data-order-edit-fields]');
            const edit = document.createElement('details');
            edit.className = 'belgrade-order-edit';
            const summary = document.createElement('summary');
            summary.textContent = 'Изменить условия или отменить';
            fields.replaceWith(edit);
            edit.append(summary, fields);
        }
        const { fulfillmentDate, fulfillmentTime, fulfillmentTimeEnd, deliveryFeeRsd, deliveryOfferRsd,
            agreedDate, agreedTime, agreedTimeEnd, agreedFee, agreedFeeConfirmed } = form.elements;
        const scheduleBounds = order.deliveryScheduleWindow ?? hours;
        if (scheduleBounds) {
            for (const input of [fulfillmentTime, fulfillmentTimeEnd]) {
                input.min = scheduleBounds.start;
                input.max = scheduleBounds.end;
            }
            const hint = form.querySelector('[data-order-delivery-hours]');
            hint.textContent = (order.deliveryScheduleWindow ? 'Покупатель выбрал · ' : 'Часы доставки · ') +
                scheduleBounds.start + '–' + scheduleBounds.end + ' по Белграду';
            hint.hidden = false;
        }
        fulfillmentDate.value = order.fulfillmentDate ?? '';
        fulfillmentTime.value = order.fulfillmentTime ?? '';
        fulfillmentTimeEnd.value = order.fulfillmentTimeEnd ?? '';
        if (['pending', 'awaiting_buyer_time'].includes(order.scheduleOffer?.state)) {
            fulfillmentDate.value = order.scheduleOffer.date;
            fulfillmentTime.value = order.scheduleOffer.start;
            fulfillmentTimeEnd.value = order.scheduleOffer.end;
        }
        deliveryFeeRsd.value = order.deliveryFeeRsd ?? '';
        deliveryFeeRsd.disabled = !order.needsDeliveryFee;
        deliveryFeeRsd.required = order.needsDeliveryFee;
        if (!order.needsDeliveryFee) deliveryFeeRsd.closest('label').remove();
        const confirm = form.querySelector('[value="confirm"]');
        const agreedDelivery = form.querySelector('[data-order-agreed-delivery]');
        if (pendingDelivery) {
            agreedDelivery.hidden = false;
            confirm.hidden = true;
            const offer = order.scheduleOffer;
            agreedDate.value = offer?.buyerDate ?? (fulfillmentDate.value || order.deliveryDate || '');
            agreedTime.value = offer?.buyerStart ?? fulfillmentTime.value;
            agreedTimeEnd.value = offer?.buyerStart ? offer.buyerEnd ?? '' : fulfillmentTimeEnd.value;
            if (hours) {
                for (const input of [agreedTime, agreedTimeEnd]) {
                    input.min = hours.start;
                    input.max = hours.end;
                }
            }
            agreedFee.closest('label').hidden = !manual && !order.needsDeliveryFee;
            agreedFee.value = order.deliveryOfferRsd ?? order.deliveryFeeRsd ?? '';
            agreedFeeConfirmed.closest('label').hidden = !manual;
        }
        if (order.deliveryFeeSource === 'zone' && Number.isInteger(order.standardDeliveryFeeRsd)) {
            form.querySelector('[value="waive_delivery"]').hidden = order.deliveryFeeRsd === 0;
            form.querySelector('[value="restore_delivery"]').hidden = order.deliveryFeeRsd === order.standardDeliveryFeeRsd;
        }
        if (manual) {
            deliveryOfferRsd.value = order.deliveryOfferRsd ?? '';
            deliveryOfferRsd.closest('label').hidden = deliveryOfferRsd.disabled = false;
            form.querySelector('[value="offer_delivery"]').hidden = false;
        }
        const nextStep = form.querySelector('[data-order-next-step]');
        nextStep.hidden = order.status !== 'confirmed';
        if (order.status === 'confirmed' && delivery && !order.courierReportedAt) {
            if (order.deliveryDispatchedAt) {
                form.querySelector('[value="undo_dispatch"]').hidden = false;
            } else {
                nextStep.value = 'dispatch_delivery';
                nextStep.textContent = 'Передать в доставку';
            }
        }
        const offerButton = form.querySelector('[value="offer_schedule"]');
        const acceptBuyer = form.querySelector('[value="accept_buyer_schedule"]');
        const dateActions = form.querySelector('[data-order-date-actions]');
        const emailScheduling = Boolean(order.emailAvailability);
        const availabilityFields = document.createElement('div');
        availabilityFields.className = 'belgrade-admin-actions';
        const intervalEditor = document.createElement('div');
        intervalEditor.className = 'belgrade-interval-editor';
        const alternativeInputs = () => [...intervalEditor.querySelectorAll('[data-alternative-start]')];
        const addInterval = document.createElement('button');
        addInterval.type = 'button';
        addInterval.className = 'adm-btn';
        addInterval.textContent = 'Добавить интервал';
        function addIntervalRow(value = '') {
            const row = document.createElement('div');
            row.className = 'belgrade-admin-actions';
            const from = document.createElement('label');
            from.textContent = 'С (Белград)';
            const start = document.createElement('input');
            start.type = 'time';
            start.dataset.alternativeStart = '';
            start.required = true;
            start.min = scheduleBounds?.start ?? '';
            start.max = shiftTimeHours(scheduleBounds?.end, -2);
            start.value = value;
            from.append(start);
            const to = document.createElement('label');
            to.textContent = 'До (Белград)';
            const end = document.createElement('input');
            end.type = 'time';
            end.readOnly = true;
            end.value = shiftTimeHours(value, 2);
            to.append(end);
            start.addEventListener('input', () => { end.value = shiftTimeHours(start.value, 2); });
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.className = 'adm-btn';
            remove.textContent = 'Убрать интервал';
            remove.addEventListener('click', () => {
                row.remove();
                addInterval.hidden = false;
                addInterval.focus();
                updateOfferButton();
            });
            row.append(from, to, remove);
            addInterval.before(row);
            addInterval.hidden = alternativeInputs().length >= 97;
            return start;
        }
        if (emailScheduling && pendingDelivery) {
            const primary = document.createElement('div');
            primary.className = 'belgrade-admin-actions';
            fulfillmentTime.closest('label').before(intervalEditor);
            primary.append(fulfillmentTime.closest('label'), fulfillmentTimeEnd.closest('label'));
            intervalEditor.append(primary, addInterval);
            fulfillmentTime.max = shiftTimeHours(scheduleBounds?.end, -2);
            const offer = order.scheduleOffer;
            const alternatives = offer?.alternativeStarts ?? (offer?.alternativeStart ? [offer.alternativeStart] : []);
            if (fulfillmentTime.value && alternatives.length) {
                const [first, ...rest] = [...alternatives, fulfillmentTime.value].sort();
                fulfillmentTime.value = first;
                fulfillmentTimeEnd.value = shiftTimeHours(first, 2);
                for (const start of rest) addIntervalRow(start);
            }
            addInterval.addEventListener('click', () => {
                addIntervalRow().focus();
                updateOfferButton();
            });
            fulfillmentTimeEnd.readOnly = true;
            fulfillmentTime.addEventListener('input', () => {
                fulfillmentTimeEnd.value = shiftTimeHours(fulfillmentTime.value, 2);
            });
        }
        if (emailScheduling && order.canOfferDeliveryDates) {
            const options = order.deliveryDateOptions;
            for (const day of options.dates) {
                const group = document.createElement('fieldset');
                const legend = document.createElement('legend');
                legend.textContent = (day === options.today ? 'Сегодня, ' : '') + day.split('-').reverse().join('.');
                group.append(legend);
                for (const [period, label, cutoff] of [['first', '08:00–15:00', '13:00'], ['second', '15:00–22:00', '20:00']]) {
                    const choice = document.createElement('label');
                    const field = document.createElement('input');
                    field.type = 'checkbox';
                    field.dataset.day = day;
                    field.value = period;
                    field.disabled = day === options.today && options.localTime >= cutoff;
                    field.checked = !field.disabled && (order.emailAvailability[day] ?? []).includes(period);
                    choice.style.display = 'block';
                    choice.append(field, ' ' + label);
                    group.append(choice);
                }
                availabilityFields.append(group);
            }
            const submit = document.createElement('button');
            submit.type = 'submit';
            submit.value = 'offer_email_dates';
            submit.className = 'adm-btn adm-btn-confirm';
            submit.formNoValidate = true;
            submit.textContent = 'Отправить даты покупателю';
            availabilityFields.append(submit);
            dateActions.prepend(availabilityFields);
        }
        const dateButtons = [...dateActions.querySelectorAll('button')];
        const dateStatus = dateActions.querySelector('[data-order-dates-status]');
        const actionStatus = form.querySelector('[data-order-action-status]');
        if (pendingDelivery) agreedDelivery.after(actionStatus);
        let submitting = false;
        offerButton.hidden = order.status !== 'pending_confirmation';
        acceptBuyer.hidden = order.scheduleOffer?.state !== 'buyer_proposed';
        if (order.deliveryDateRequired) {
            dateActions.hidden = !order.canOfferDeliveryDates;
            const dateOptions = order.deliveryDateOptions;
            form.querySelector('[value="offer_dates_today"]').hidden = emailScheduling || !dateOptions?.dates.includes(dateOptions.today);
            form.querySelector('[value="offer_dates_tomorrow"]').hidden = emailScheduling;
            const waitingForBuyer = !order.deliveryDate || order.canOfferDeliveryDates || !order.deliveryPreference;
            offerButton.hidden ||= waitingForBuyer;
            acceptBuyer.hidden ||= waitingForBuyer;
            fulfillmentDate.value = order.deliveryDate ?? '';
            fulfillmentDate.closest('label').hidden = fulfillmentDate.disabled = true;
            for (const input of [fulfillmentTime, fulfillmentTimeEnd]) {
                input.closest('label').hidden = input.disabled = offerButton.hidden;
            }
            intervalEditor.hidden = offerButton.hidden;
            form.querySelector('[data-order-schedule-time] span').textContent = 'С (Белград)';
            form.querySelector('[data-order-schedule-end]').textContent = 'До (Белград)';
            fulfillmentTimeEnd.required = !offerButton.hidden;
            form.querySelector('[data-order-delivery-hours]').hidden ||= waitingForBuyer;
        }
        if (order.status === 'pending_confirmation') {
            const primary = !acceptBuyer.hidden ? acceptBuyer :
                offerButton.hidden ? form.querySelector('[value="offer_delivery"]') : offerButton;
            primary.classList.add('belgrade-order-primary');
        }
        function updateOfferButton() {
            if (submitting) return;
            const offer = order.scheduleOffer;
            const waiting = ['pending', 'awaiting_buyer_time'].includes(offer?.state);
            const delivery = scheduleDeliveryState(offer);
            const additional = alternativeInputs().map(input => input.value);
            const offeredStarts = offer?.alternativeStarts ?? (offer?.alternativeStart ? [offer.alternativeStart] : []);
            const sameWindows = emailScheduling
                ? [fulfillmentTime.value, ...additional].sort().join(',') === [offer?.start, ...offeredStarts].sort().join(',')
                : offer?.start === fulfillmentTime.value && offer?.end === fulfillmentTimeEnd.value;
            const sameWindow = waiting && offer.date === fulfillmentDate.value && sameWindows &&
                (!manual || deliveryOfferRsd.valueAsNumber === order.deliveryOfferRsd);
            const waitingLabel = { pending: 'Предложение в очереди', sending: 'Отправляется…',
                sent: 'Ожидаем ответа покупателя', uncertain: 'Отправка не подтверждена' }[delivery];
            offerButton.disabled = sameWindow && (offer.state === 'awaiting_buyer_time' || Boolean(waitingLabel));
            if (offerButton.disabled) {
                offerButton.textContent = offer.state === 'awaiting_buyer_time' ? 'Ждём вариант покупателя' : waitingLabel;
            } else if (sameWindow && ['failed', 'skipped'].includes(delivery)) {
                offerButton.textContent = 'Отправить предложение ещё раз';
            } else {
                offerButton.textContent = order.deliveryDateRequired
                    ? (additional.length ? (manual ? 'Предложить интервалы и стоимость' : 'Предложить интервалы доставки') :
                        manual ? 'Предложить интервал и стоимость' : offer ? 'Предложить другой интервал' : 'Предложить интервал доставки')
                    : (offer ? 'Предложить другое время' : 'Предложить время');
            }
        }

        function updateDateButtons() {
            if (submitting || dateActions.hidden) return;
            const offered = Boolean(order.offeredDeliveryDates?.length);
            const state = order.deliveryDatesNotification;
            const retry = ['failed', 'skipped'].includes(state);
            dateButtons.forEach(button => { button.disabled = !emailScheduling && offered && !retry; });
            dateStatus.hidden = !offered;
            dateStatus.textContent = !offered ? '' : ({
                pending: order.telegramDeliveryDatesNotification ? 'Даты поставлены в очередь Telegram.' : 'Письмо с датами в очереди.',
                sending: order.telegramDeliveryDatesNotification ? 'Отправляем даты в Telegram…' : 'Отправляем письмо с датами…',
                sent: 'Даты отправлены. Ждём выбора покупателя.',
                uncertain: 'Отправка пока не подтверждена. Даты доступны по ссылке на заказ.',
                failed: 'Не удалось отправить предложение. Можно отправить даты ещё раз.',
                skipped: 'Сообщение не отправлено. Можно отправить даты ещё раз.'
            }[state] ?? 'Даты доступны по ссылке на заказ.');
        }

        function watchDelivery(attempts = 12) {
            const inProgress = ['pending', 'sending'];
            const schedulePending = order.scheduleOffer?.state === 'pending' && inProgress.includes(scheduleDeliveryState(order.scheduleOffer));
            const datesPending = !dateActions.hidden && inProgress.includes(order.deliveryDatesNotification);
            if (!attempts || (!schedulePending && !datesPending)) return;
            const version = order.version;
            setTimeout(async () => {
                if (!article.isConnected || submitting || version !== order.version) return;
                try {
                    const data = await api(endpoint + '?order=' + encodeURIComponent(order.orderNumber));
                    if (!article.isConnected || submitting || version !== order.version) return;
                    const latest = data?.orders[0];
                    if (!latest) return;
                    if (latest.version !== version) {
                        actionStatus.textContent = 'По заказу есть обновление. Обновите список.';
                        return;
                    }
                    order.scheduleOffer = latest.scheduleOffer;
                    order.deliveryDatesNotification = latest.deliveryDatesNotification;
                    order.telegramDeliveryDatesNotification = latest.telegramDeliveryDatesNotification;
                    renderScheduleOffer(article, order.scheduleOffer);
                    updateOfferButton();
                    updateDateButtons();
                } catch { /* The action status stays visible while polling retries. */ }
                watchDelivery(attempts - 1);
            }, 5000);
        }
        form.addEventListener('input', updateOfferButton);
        updateOfferButton();
        updateDateButtons();
        watchDelivery();
        confirm.textContent = order.status === 'confirmed'
            ? 'Сохранить условия' : 'Подтвердить вручную';
        form.addEventListener('submit', async event => {
            event.preventDefault();
            const selected = event.submitter?.value;
            const offerDates = ['offer_dates_today', 'offer_dates_tomorrow', 'offer_email_dates'].includes(selected);
            const action = offerDates ? 'offer_dates' : selected;
            if (!action || submitting) return;
            if (action === 'cancel' && !window.confirm('Отменить заказ №' + reference + '?')) return;
            if (action === 'restore_delivery' &&
                !window.confirm('Вернуть доставку за ' + formatPrice(order.standardDeliveryFeeRsd) + '? Покупателю придёт новый итог.')) return;
            const body = { action, version: order.version };
            const fieldError = (field, text) => { actionStatus.textContent = text; field.focus(); };
            if (selected === 'offer_email_dates') {
                const fields = [...availabilityFields.querySelectorAll('input:checked:not(:disabled)')];
                if (!fields.length) {
                    actionStatus.textContent = 'Отметьте хотя бы одну половину дня.';
                    availabilityFields.querySelector('input:not(:disabled)')?.focus();
                    return;
                }
                body.availability = {};
                for (const field of fields) (body.availability[field.dataset.day] ??= []).push(field.value);
            } else if (offerDates) body.includeToday = selected === 'offer_dates_today';
            if (action === 'offer_delivery') {
                if (!deliveryOfferRsd.value || !deliveryOfferRsd.reportValidity()) {
                    actionStatus.textContent = 'Введите стоимость доставки в RSD.';
                    deliveryOfferRsd.focus();
                    return;
                }
                body.deliveryFeeRsd = deliveryOfferRsd.valueAsNumber;
            }
            if (action === 'confirm_agreed_delivery') {
                if (!agreedDelivery.open) return;
                if (!agreedDate.value) return fieldError(agreedDate, 'Укажите согласованную дату доставки.');
                if (!agreedTime.value) return fieldError(agreedTime, 'Укажите согласованное время доставки.');
                if (agreedTimeEnd.value && agreedTimeEnd.value <= agreedTime.value) {
                    return fieldError(agreedTimeEnd, errors.SCHEDULE_WINDOW_REQUIRED);
                }
                const invalidTime = [agreedTime, agreedTimeEnd].find(input => !input.validity.valid);
                if (invalidTime) return fieldError(invalidTime, errors.SCHEDULE_OUTSIDE_DELIVERY_HOURS);
                if (manual || order.needsDeliveryFee) {
                    if (!agreedFee.value || !agreedFee.validity.valid) return fieldError(agreedFee, errors.DELIVERY_FEE_REQUIRED);
                    body.deliveryFeeRsd = agreedFee.valueAsNumber;
                }
                if (manual) {
                    if (!agreedFeeConfirmed.checked) return fieldError(agreedFeeConfirmed, errors.DELIVERY_AGREEMENT_REQUIRED);
                    body.deliveryAgreed = true;
                }
                body.fulfillmentDate = agreedDate.value;
                body.fulfillmentTime = agreedTime.value;
                if (agreedTimeEnd.value) body.fulfillmentTimeEnd = agreedTimeEnd.value;
            }
            if (action === 'confirm' || action === 'offer_schedule') {
                if (action === 'offer_schedule') {
                    if (!fulfillmentDate.value) return fieldError(fulfillmentDate, 'Укажите дату получения.');
                    if (!fulfillmentTime.value) return fieldError(fulfillmentTime, 'Укажите начало интервала.');
                    if (!fulfillmentTimeEnd.value) return fieldError(fulfillmentTimeEnd, 'Укажите конец интервала.');
                    if (fulfillmentTimeEnd.value <= fulfillmentTime.value) {
                        return fieldError(fulfillmentTimeEnd, errors.SCHEDULE_WINDOW_REQUIRED);
                    }
                    const invalidTime = [fulfillmentTime, fulfillmentTimeEnd].find(input => !input.validity.valid);
                    if (invalidTime) {
                        return fieldError(invalidTime, order.deliveryScheduleWindow
                            ? errors.SCHEDULE_OUTSIDE_DELIVERY_PREFERENCE : errors.SCHEDULE_OUTSIDE_DELIVERY_HOURS);
                    }
                    if (order.needsDeliveryFee && (!deliveryFeeRsd.value || !deliveryFeeRsd.validity.valid)) {
                        return fieldError(deliveryFeeRsd, errors.DELIVERY_FEE_REQUIRED);
                    }
                    if (manual && (!deliveryOfferRsd.value || !deliveryOfferRsd.validity.valid)) {
                        return fieldError(deliveryOfferRsd, errors.DELIVERY_FEE_REQUIRED);
                    }
                }
                if (!order.deliveryDateRequired) body.fulfillmentDate = fulfillmentDate.value;
                body.fulfillmentTime = fulfillmentTime.value;
                if (fulfillmentTimeEnd.value) body.fulfillmentTimeEnd = fulfillmentTimeEnd.value;
                if (emailScheduling && action === 'offer_schedule') {
                    const starts = new Set([fulfillmentTime.value]);
                    for (const field of alternativeInputs()) {
                        if (!field.value) return fieldError(field, 'Укажите начало интервала.');
                        if (!field.validity.valid) return fieldError(field, errors.SCHEDULE_OUTSIDE_DELIVERY_PREFERENCE);
                        if (starts.has(field.value)) return fieldError(field, errors.SCHEDULE_DUPLICATE_WINDOW);
                        starts.add(field.value);
                    }
                    body.alternativeStarts = [...starts].slice(1);
                }
                if (order.needsDeliveryFee) body.deliveryFeeRsd = Number(deliveryFeeRsd.value);
                if (manual && action === 'offer_schedule') body.deliveryFeeRsd = deliveryOfferRsd.valueAsNumber;
            }
            const controls = [...form.querySelectorAll('button:not(:disabled)')];
            submitting = true;
            controls.forEach(control => { control.disabled = true; });
            const originalLabel = event.submitter.textContent;
            if (action === 'offer_schedule' || offerDates) event.submitter.textContent = 'Отправляем…';
            actionStatus.textContent = offerDates ? 'Сохраняем даты доставки…' :
                action === 'offer_schedule' ? 'Отправляем предложение времени…' : 'Сохраняем…';
            try {
                const saved = await api(endpoint + '/' + encodeURIComponent(order.orderNumber), { method: 'PUT', body });
                if (!saved) throw new Error('SESSION_REQUIRED');
                order.version = saved.version;
                if (offerDates) {
                    order.offeredDeliveryDates = saved.offeredDeliveryDates;
                    order.deliveryDatesNotification = saved.deliveryDatesNotification;
                    order.telegramDeliveryDatesNotification = saved.telegramDeliveryDatesNotification;
                    if (body.availability) order.emailAvailability = body.availability;
                }
                if (saved.scheduleOffer) {
                    if (manual && action === 'offer_schedule') order.deliveryOfferRsd = body.deliveryFeeRsd;
                    order.scheduleOffer = saved.scheduleOffer;
                    acceptBuyer.hidden = true;
                    renderScheduleOffer(article, order.scheduleOffer);
                }
                if (action === 'accept_buyer_schedule') acceptBuyer.hidden = true;
                const notice = action === 'dispatch_delivery' ? 'Заказ передан в доставку.' :
                    action === 'undo_dispatch' ? 'Отметка о передаче снята.' :
                    offerDates ? 'Даты сохранены.' :
                    action === 'offer_schedule' ? 'Время сохранено. Уведомление поставлено в очередь.' :
                    action === 'accept_buyer_schedule' ? 'Время покупателя согласовано. Заказ подтверждён.' :
                    action === 'confirm_agreed_delivery' ? 'Дата и время доставки сохранены. Заказ подтверждён.' :
                    action === 'offer_delivery' ? 'Предложение добавлено в очередь уведомлений.' :
                    'Заказ №' + reference + ' обновлён.';
                actionStatus.textContent = notice;
                if (action === 'confirm_agreed_delivery' && saved.status === 'confirmed' && article.isConnected) {
                    await changeFilter('confirmed', order.orderNumber, notice);
                } else {
                    await loadPage(false, notice);
                }
            } catch (error) {
                actionStatus.textContent = errors[error.message] ?? 'Не удалось сохранить заказ.';
            } finally {
                submitting = false;
                controls.forEach(control => { control.disabled = false; });
                event.submitter.textContent = originalLabel;
                updateOfferButton();
                updateDateButtons();
                if ((offerDates || action === 'offer_schedule') && article.isConnected) watchDelivery();
            }
        });
        return article;
    }

    function scheduleDeliveryState(offer) {
        return offer?.notifications?.buyer_telegram ?? offer?.notifications?.email;
    }

    function renderScheduleOffer(article, offer) {
        if (!offer) return;
        const { state, date, start, end, buyerDate, buyerStart, buyerEnd, notifications } = offer;
        const status = article.querySelector('[data-order-schedule-offer]');
        const label = {
            pending: { pending: 'Предложение в очереди', sending: 'Отправляем предложение', sent: 'Ожидаем ответа покупателя' }[
                scheduleDeliveryState(offer)] ?? 'Предложение сохранено',
            awaiting_buyer_time: 'Покупатель выбрал другое время. Ждём его вариант',
            declined: 'Покупатель просит другое время',
            expired: 'Предыдущее предложение больше не действует',
            buyer_proposed: 'Покупатель предложил время',
            buyer_expired: 'Предложение покупателя больше не действует',
            outside_hours: 'Предложенное время выходит за часы доставки'
        }[state];
        status.hidden = !label;
        if (label) {
            const alternatives = offer.alternativeStarts ?? (offer.alternativeStart ? [offer.alternativeStart] : []);
            const windows = [...alternatives.map(time => time + '–' + shiftTimeHours(time, 2)), start + (end ? '–' + end : '')];
            const timing = buyerDate ? formatSchedule(buyerDate, buyerStart, buyerEnd) :
                windows.length > 1 ? formatSchedule(date, windows.join(' / ')) : formatSchedule(date, start, end);
            status.textContent = label + ' · ' + timing;
        }
        const delivery = article.querySelector('[data-order-schedule-notifications]');
        const labels = { pending: 'в очереди', sending: 'отправляется', sent: 'отправлено',
            failed: 'не отправлено', skipped: 'пропущено', uncertain: 'отправка не подтверждена' };
        delivery.hidden = state !== 'pending';
        if (state === 'pending') {
            const channels = [['buyer_telegram', 'Telegram'], ['email', 'Письмо']]
                .filter(([key]) => labels[notifications?.[key]])
                .map(([key, name]) => name + ' — ' + labels[notifications[key]]);
            delivery.textContent = [...channels, 'Время доступно по ссылке на заказ'].join(' · ');
        }
    }

    function shiftTimeHours(time, hours) {
        if (!time) return '';
        const hour = Number(time.slice(0, 2)) + hours;
        return hour >= 0 && hour <= 23 ? String(hour).padStart(2, '0') + time.slice(2) : '';
    }

    function formatSchedule(date, start, end) {
        return date + ' ' + start + (end ? '–' + end : '');
    }

    function renderCourierControls(article, order) {
        const controls = article.querySelector('[data-courier-controls]');
        if (!controls) return;
        const button = controls.querySelector('[data-courier-invite]');
        const actions = controls.querySelector('[data-courier-share-actions]');
        const telegram = actions.querySelector('[data-courier-telegram]');
        const share = actions.querySelector('[data-courier-share]');
        const copy = actions.querySelector('[data-courier-copy]');
        const input = controls.querySelector('[data-courier-link]');
        const status = controls.querySelector('[data-courier-status]');
        if (order.courierReportedAt) {
            controls.hidden = false;
            button.hidden = true;
            status.textContent = 'Курьер сообщил о вручении · ' + createdAt.format(new Date(order.courierReportedAt));
            return;
        }
        if (!order.canInviteCourier || order.fulfillment !== 'delivery' || order.status !== 'confirmed') return;
        controls.hidden = false;
        if (!order.telegramLinked) {
            status.textContent = 'Покупатель не подключил Telegram. Курьер сможет отметить вручение.';
        }
        let assigned = order.courierAssigned === true;
        share.hidden = typeof navigator.share !== 'function';
        share.addEventListener('click', async () => {
            try {
                await navigator.share({ url: input.value });
            } catch (error) {
                if (error.name !== 'AbortError') status.textContent = 'Скопируйте ссылку и отправьте её курьеру в личном сообщении.';
            }
        });
        copy.addEventListener('click', async () => {
            const url = input.value;
            try {
                if (typeof ClipboardItem === 'function' && navigator.clipboard?.write) {
                    const anchor = document.createElement('a');
                    anchor.href = url;
                    anchor.textContent = url;
                    anchor.dataset.entityType = 'MessageEntityTextUrl';
                    await navigator.clipboard.write([new ClipboardItem({
                        'text/html': new Blob([anchor.outerHTML], { type: 'text/html' }),
                        'text/plain': new Blob([url], { type: 'text/plain' })
                    })]).catch(() => navigator.clipboard.writeText(url));
                } else {
                    await navigator.clipboard.writeText(url);
                }
                status.textContent = 'Ссылка скопирована. Отправьте её курьеру в личном сообщении.';
            } catch {
                input.parentElement.hidden = false;
                input.focus();
                input.select();
                status.textContent = 'Скопируйте выделенную ссылку и отправьте её курьеру в личном сообщении.';
            }
        });
        button.textContent = assigned ? 'Заменить курьера' : 'Ссылка для курьера';
        button.addEventListener('click', async () => {
            if (assigned && !window.confirm('Заменить курьера для этого заказа? Предыдущий потеряет доступ.')) return;
            button.disabled = true;
            try {
                const { link } = await api(endpoint + '/' + encodeURIComponent(order.orderNumber) + '/courier-invite', {
                    method: 'POST', body: { replace: assigned }
                });
                if (!/^https:\/\/t\.me\/[A-Za-z0-9_]{5,32}\?start=courier_[A-Za-z0-9_-]{32}$/.test(link)) {
                    throw new Error('INVALID_COURIER_LINK');
                }
                input.value = link;
                input.parentElement.hidden = true;
                const shareUrl = new URL('https://t.me/share/url');
                shareUrl.searchParams.set('url', link);
                telegram.href = shareUrl.href;
                actions.hidden = false;
                assigned = false;
                button.textContent = 'Создать новую ссылку';
                status.textContent = 'Отправьте ссылку курьеру в личном сообщении.';
            } catch (error) {
                if (error.message === 'COURIER_ALREADY_ASSIGNED') {
                    assigned = true;
                    button.textContent = 'Заменить курьера';
                    status.textContent = 'Курьер уже подключился к заказу.';
                    actions.hidden = true;
                    input.parentElement.hidden = true;
                } else {
                    status.textContent = 'Не удалось создать ссылку. Обновите список заказов и проверьте статус.';
                }
            } finally {
                button.disabled = false;
            }
        });
    }

    function addAddressReviewSuggestions(form) {
        const { area, street, house } = form.elements;
        const inputs = [area, street, house];
        const list = form.querySelector('[data-address-review-suggestions]');
        let activeInput;
        let timer;
        let version = 0;

        function clear() {
            activeInput = null;
            version++;
            clearTimeout(timer);
            list.hidden = true;
            list.replaceChildren();
        }

        function suggest(input) {
            clear();
            const index = inputs.indexOf(input);
            if (index < 0) return;
            const field = input.name;
            const query = input.value.trim();
            const district = area.value.trim();
            const streetName = street.value.trim();
            if ((field === 'street' && (!district || !query)) ||
                (field === 'house' && (!district || !streetName))) return;

            activeInput = input;
            const requestVersion = version;
            timer = setTimeout(async () => {
                try {
                    const result = await api('/shop/belgrade/address-suggestions', { method: 'POST',
                        body: { field, query, ...(index > 0 && { area: district }), ...(index === 2 && { street: streetName }) } });
                    if (version !== requestVersion || !form.isConnected || !result?.suggestions?.length) return;
                    input.closest('.belgrade-address-review-field').append(list);
                    list.replaceChildren(...result.suggestions.map(({ value }) => {
                        const item = document.createElement('li');
                        const button = document.createElement('button');
                        button.type = 'button';
                        button.textContent = value;
                        button.addEventListener('mousedown', event => {
                            if (event.button === 0) event.preventDefault();
                        });
                        button.addEventListener('click', () => {
                            input.value = value;
                            input.focus();
                            clear();
                            inputs[index + 1]?.focus();
                        });
                        item.append(button);
                        return item;
                    }));
                    list.hidden = false;
                } catch {
                    // The administrator can still enter the address manually.
                }
            }, 180);
        }

        form.addEventListener('input', event => {
            if (inputs.includes(event.target) && !event.isComposing) suggest(event.target);
        });
        form.addEventListener('focusin', event => {
            if (inputs.includes(event.target)) suggest(event.target);
        });
        form.addEventListener('focusout', event => {
            if (event.relatedTarget !== activeInput && !list.contains(event.relatedTarget)) clear();
        });
        form.addEventListener('keydown', event => {
            if (event.key !== 'Escape' || !activeInput) return;
            event.preventDefault();
            activeInput.focus();
            clear();
        });
        form.addEventListener('submit', clear);
    }

    function renderAddressHistory(article, order) {
        const details = article.querySelector('[data-order-address-history]');
        if (!details || order.fulfillment !== 'delivery') return;
        details.hidden = false;
        const notice = details.querySelector('[data-address-history-status]');
        const history = details.querySelector('[data-address-history-list]');
        const form = details.querySelector('[data-address-review]');
        const url = endpoint + '/' + order.orderNumber;
        if (order.hasAddressHistory) {
            details.addEventListener('toggle', async () => {
                if (!details.open || history.children.length) return;
                notice.textContent = 'Загрузка…';
                try {
                    const result = await api(url + '/address-history');
                    history.replaceChildren(...result.orders.map(previous => {
                        const row = document.createElement('li');
                        const fee = previous.deliveryFeeRsd === null ? 'по согласованию' : formatPrice(previous.deliveryFeeRsd);
                        row.textContent = '№' + previous.publicCode + ' · ' + createdAt.format(new Date(previous.createdAt)) +
                            ' · ' + statuses[previous.status] + ' · ' + fee;
                        return row;
                    }));
                    notice.textContent = result.orders.length ? '' : 'Доставок по адресу пока нет.';
                } catch {
                    notice.textContent = 'Не удалось загрузить историю.';
                }
            });
            return;
        }
        if (order.deliveryRateReason === 'outside_reviewed') {
            notice.textContent = 'Адрес отмечен как находящийся вне зоны акции.';
            return;
        }
        form.hidden = false;
        addAddressReviewSuggestions(form);
        notice.textContent = 'Сверьте адрес заказа с реестром, чтобы учесть его в истории доставок.';
        form.addEventListener('submit', async event => {
            event.preventDefault();
            const outside = event.submitter?.value === 'outside';
            if (outside && !window.confirm('Отметить адрес как находящийся вне зоны акции?')) return;
            const body = { action: 'review_address', version: order.version,
                ...(outside ? { outsideDelivery: true } : { addressReview: Object.fromEntries(new FormData(form)) }) };
            const buttons = [...form.querySelectorAll('button')];
            buttons.forEach(button => { button.disabled = true; });
            try {
                await api(url, { method: 'PUT', body });
                await loadPage(false, 'Проверка адреса сохранена.');
            } catch (error) {
                notice.textContent = errors[error.message] ?? 'Не удалось сохранить адрес.';
            } finally {
                buttons.forEach(button => { button.disabled = false; });
            }
        });
    }

    async function loadPage(append = false, notice = '') {
        const version = ++loadVersion;
        const openOrder = orderToOpen;
        const query = new URLSearchParams();
        const status = filter === 'closed' ? archiveFilter.value : filter;
        if (filter === 'feedback') query.set('feedbackDue', 'true');
        else if (status) query.set('status', status);
        if (append && next) query.set('before', next);
        const suffix = query.size ? '?' + query : '';
        refresh.disabled = more.disabled = true;
        message.textContent = 'Загрузка…';

        try {
            const data = await api(endpoint + suffix);
            if (!data) throw new Error('SESSION_REQUIRED');
            if (version !== loadVersion) return;
            const orders = data.orders;
            const preferredNumber = openOrder ?? selected?.order.orderNumber;
            if (!append && preferredNumber && !orders.some(order => order.orderNumber === preferredNumber)) {
                query.set('order', preferredNumber);
                const result = await api(endpoint + '?' + query).catch(() => null);
                if (version !== loadVersion) return;
                const order = result?.orders?.[0];
                if (order) orders.unshift(order);
            }
            orderToOpen = null;
            const selectedNumber = selected?.order.orderNumber;
            const focusInDetail = detail.contains(document.activeElement);
            if (append) {
                const loadedNumbers = new Set(entries.map(({ order }) => order.orderNumber));
                entries.push(...orders.filter(order => !loadedNumbers.has(order.orderNumber)).map(renderOrderRow));
            } else {
                entries = orders.map(renderOrderRow);
            }
            next = data.next;
            more.parentElement.hidden = !next;
            renderQueue(openOrder ?? selectedNumber);
            const openedOrder = openOrder && selected?.order.orderNumber === openOrder;
            if (openedOrder) {
                showOrder(selected, true);
                if (openOrder === linkedOrder && selected.order.status === 'pending_confirmation') {
                    void api(endpoint + '/' + linkedOrder + '/acknowledge', { method: 'POST', keepalive: true }).catch(() => {
                        if (version === loadVersion) message.textContent = 'Не удалось отключить напоминания. Откройте ссылку ещё раз.';
                    });
                }
            }
            if (notice && !append && !openedOrder && selected?.order.orderNumber !== selectedNumber) {
                queue.dataset.orderScreen = 'list';
                back.hidden = true;
            }
            message.textContent = notice || (entries.length ? '' :
                filter === 'feedback' ? 'Пока нет заказов, по которым пора запросить отзыв.' : 'Заказов пока нет.');
            if (notice && openedOrder) {
                detail.querySelector('[data-order-title]').focus({ preventScroll: true });
            } else if (focusInDetail && !append) {
                const currentTitle = selected?.order.orderNumber === selectedNumber && detail.querySelector('[data-order-title]');
                (currentTitle || message).focus({ preventScroll: true });
            }
            if (!append) void refreshAttention();
        } catch {
            if (version === loadVersion) message.textContent = 'Не удалось загрузить заказы.';
        } finally {
            if (version === loadVersion) refresh.disabled = more.disabled = false;
        }
    }

    function changeFilter(value, keepOrder = null, notice = '') {
        filter = value;
        orderToOpen = keepOrder;
        archive.hidden = filter !== 'closed';
        for (const button of filters) {
            button.setAttribute('aria-pressed', String(button.dataset.orderFilter === filter));
        }
        entries = [];
        next = null;
        more.parentElement.hidden = true;
        showOrder(undefined);
        renderQueue();
        searchEmpty.hidden = true;
        return loadPage(false, notice);
    }

    for (const button of filters) {
        button.addEventListener('click', () => {
            if (filter !== button.dataset.orderFilter || orderToOpen) return changeFilter(button.dataset.orderFilter);
        });
    }
    archiveFilter.addEventListener('change', () => changeFilter('closed'));
    search.addEventListener('input', () => renderQueue());
    back.addEventListener('click', () => {
        queue.dataset.orderScreen = 'list';
        back.hidden = true;
        selected?.row.firstElementChild.focus();
    });
    refresh.addEventListener('click', () => {
        void loadOrdering();
        void loadPage();
    });
    more.addEventListener('click', () => loadPage(true));
    for (const tab of kitchenTabs) {
        tab.addEventListener('click', () => {
            if (tab.getAttribute('aria-pressed') === 'true') return;
            for (const button of kitchenTabs) button.setAttribute('aria-pressed', String(button === tab));
            for (const panel of kitchenPanels) panel.hidden = panel.dataset.kitchenPanel !== tab.dataset.kitchenTab;
            if (sales && !sales.hidden) void loadSales();
            else salesVersion++;
            if (tab.dataset.kitchenTab === 'discounts') void gifts.load();
            if (!stock.hidden) void loadStock();
        });
    }
    section.querySelector('[data-open-delivery]').addEventListener('click', () => window.switchTab('belgrade-delivery'));
    stockRefresh?.addEventListener('click', () => loadStock());
    productManagement?.addEventListener('toggle', () => { if (productManagement.open) void loadProducts(); });
    function setupDeliverySchedule() {
        const panel = document.getElementById('sec-belgrade-delivery-schedule');
        if (!panel) return;
        const dateInput = panel.querySelector('[data-schedule-date]');
        const upcoming = panel.querySelector('[data-schedule-upcoming]');
        const refreshSchedule = panel.querySelector('[data-schedule-refresh]');
        const notice = panel.querySelector('[data-schedule-message]');
        const days = panel.querySelector('[data-schedule-days]');
        const dayTemplate = panel.querySelector('[data-schedule-day]');
        const orderTemplate = panel.querySelector('[data-schedule-order]');
        const dayFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'full', timeZone: 'UTC' });
        let fetchSchedule;
        let requestVersion = 0;

        function renderDelivery(order) {
            const row = orderTemplate.content.firstElementChild.cloneNode(true);
            const find = field => row.querySelector('[data-schedule-' + field + ']');
            const show = (field, value) => {
                const element = find(field);
                element.textContent = value;
                element.hidden = !value;
            };
            show('time', [order.fulfillmentTime, order.fulfillmentTimeEnd].filter(Boolean).join('–'));
            const status = find('status');
            status.dataset.orderState = order.status;
            status.textContent = order.status === 'completed' ? 'Доставлен' :
                order.courierReportedAt ? 'Курьер сообщил о вручении' : statusLabel(order);
            const link = find('order-link');
            link.href = '?tab=belgrade-orders&order=' + encodeURIComponent(order.orderNumber);
            link.textContent = 'Заказ №' + (order.publicCode ?? order.orderNumber);
            show('customer', order.customerName);
            show('address', order.address);
            show('zone', order.deliveryZoneName);
            const phone = find('phone');
            phone.href = 'tel:' + order.phone;
            phone.textContent = order.phone;
            show('contact', [contactChannels[order.contactChannel], order.contactHandle].filter(Boolean).join(' · '));
            show('email', order.email);
            const items = find('items');
            for (const item of order.items) {
                const product = document.createElement('li');
                product.textContent = productName(item) + ' × ' + item.quantity;
                items.append(product);
            }
            items.hidden = !order.items.length;
            const fee = order.deliveryFeeRsd;
            show('fee', 'Доставка · ' + (fee === null ? 'тариф уточняется' : formatPrice(fee)));
            show('total', fee === null ? 'Товары · ' + formatPrice(order.subtotalRsd) :
                'Итого · ' + formatPrice(order.subtotalRsd + fee));
            return row;
        }

        async function loadSchedule() {
            const version = ++requestVersion;
            const date = dateInput.value;
            const today = belgradeDate.format();
            const query = date ? '?date=' + encodeURIComponent(date) : '';
            refreshSchedule.disabled = true;
            notice.textContent = 'Загрузка плана доставок…';
            days.replaceChildren();
            try {
                const { orders } = await fetchSchedule('/admin/shop/belgrade/delivery-schedule' + query);
                if (version !== requestVersion) return;
                const groups = new Map();
                for (const order of orders) {
                    const day = order.fulfillmentDate;
                    if (!groups.has(day)) {
                        const group = dayTemplate.content.firstElementChild.cloneNode(true);
                        const heading = group.querySelector('time');
                        heading.dateTime = day;
                        heading.textContent = (day === today ? 'Сегодня · ' : '') +
                            dayFormat.format(new Date(day + 'T00:00:00Z'));
                        groups.set(day, group.querySelector('ul'));
                        days.append(group);
                    }
                    groups.get(day).append(renderDelivery(order));
                }
                notice.textContent = orders.length ? '' : date ? 'На эту дату нет согласованных доставок.' :
                    'С сегодняшнего дня нет согласованных доставок.';
            } catch {
                if (version === requestVersion) {
                    days.replaceChildren();
                    notice.textContent = 'Не удалось загрузить план доставок.';
                }
            } finally {
                if (version === requestVersion) refreshSchedule.disabled = false;
            }
        }

        dateInput.addEventListener('change', loadSchedule);
        refreshSchedule.addEventListener('click', loadSchedule);
        upcoming.addEventListener('click', () => {
            dateInput.value = '';
            void loadSchedule();
        });
        return fetchApi => {
            fetchSchedule = fetchApi;
            return loadSchedule();
        };
    }

    window.AdminBelgrade = { refreshAttention, loadDeliverySchedule: setupDeliverySchedule(), load(fetchApi) {
        api = fetchApi;
        void loadOrdering();
        if (!section.querySelector('#kitchen-discounts').hidden) void gifts.load();
        if (sales && !sales.hidden) void loadSales();
        if (!stock.hidden) void loadStock();
        if (productManagement?.open && !productManagement.parentElement.hidden) void loadProducts();
        return loadPage();
    } };
})();

(() => {
    const section = document.getElementById('sec-belgrade-delivery');
    if (!section) return;
    const path = '/admin/shop/belgrade/delivery';
    const find = selector => section.querySelector(selector);
    const message = find('[data-delivery-message]');
    const previewResult = find('[data-delivery-result]');
    const settings = find('[data-delivery-settings]');
    const preview = find('[data-delivery-preview]');
    const zones = find('[data-delivery-zones]');
    const add = find('[data-delivery-add]');
    const template = find('[data-delivery-zone]');
    const promotionPanel = find('[data-delivery-promotion]');
    const promotionForm = promotionPanel?.querySelector('form');
    const audit = find('[data-promotion-audit]');
    const sideLabels = { all: '', odd: 'нечётные', even: 'чётные' };
    const errorCopy = {
        DELIVERY_CHANGED: 'Настройки изменились. Откройте вкладку заново и проверьте актуальные значения.',
        ZONE_RULES_CONFLICT: 'Адресное правило пересекается с правилом другой активной или отключённой зоны. Уточните адреса или диапазоны.',
        INVALID_ZONE_RULES: 'Проверьте название и настройки рабочей зоны.',
        PROMOTION_DATES_OR_ZONES: 'Проверьте даты и выберите хотя бы одну зону.',
        PROMOTION_ADDRESS_HISTORY_REVIEW: 'Сначала проверьте прошлые заказы с бесплатной доставкой.',
        PROMOTION_ADDRESS_CATALOG_REQUIRED: 'Для включения акции подключите адресный реестр.'
    };
    let api;
    let settingsVersion;
    let promotionVersion;

    function request(suffix = '', method, body) {
        return api(path + suffix, method ? { method, body } : undefined).then(data => {
            if (!data) throw new Error('SESSION_REQUIRED');
            return data;
        });
    }

    function parseRules(value) {
        return value.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => {
            const fields = line.split('|').map(field => field.trim());
            const [street, area, number, side] = fields;
            const range = /^(\d+)\s*[-–]\s*(\d+)$/.exec(number ?? '');
            const matchedSide = Object.keys(sideLabels).find(key => sideLabels[key] === side);
            if (!street || fields.length > 4 || (side && (!range || !matchedSide))) {
                throw new Error('INVALID_ZONE_RULES');
            }
            const rule = { street, ...(area && { area }) };
            if (range) return { ...rule, from: Number(range[1]), to: Number(range[2]), side: matchedSide ?? 'all' };
            if (number) return { ...rule, house: number };
            return rule;
        });
    }

    function formatRule(rule) {
        const number = rule.house ?? (rule.from === undefined ? '' : rule.from + '–' + rule.to);
        const parts = [rule.street, rule.area ?? '', number, sideLabels[rule.side] ?? ''];
        while (!parts.at(-1)) parts.pop();
        return parts.join(' | ');
    }

    function showError(error, fallback) {
        message.textContent = errorCopy[error.message] ?? fallback;
    }

    function renderZone(zone) {
        const article = template.content.firstElementChild.cloneNode(true);
        const form = article.querySelector('form');
        const { name, feeRsd, displayOrder, state, rules, geometry } = form.elements;
        article.querySelector('[data-zone-title]').textContent = zone.name || 'Новая зона';
        name.value = zone.name;
        feeRsd.value = zone.feeRsd;
        displayOrder.value = zone.displayOrder;
        state.value = zone.state;
        state.disabled = !zone.id;
        rules.value = zone.rules.map(formatRule).join('\n');
        geometry.value = zone.geometry ? JSON.stringify(zone.geometry) : '';
        form.addEventListener('submit', async event => {
            event.preventDefault();
            const button = form.querySelector('button');
            button.disabled = true;
            try {
                const body = {
                    name: name.value.trim(), feeRsd: feeRsd.valueAsNumber, displayOrder: displayOrder.valueAsNumber,
                    state: state.value, rules: parseRules(rules.value),
                    geometry: geometry.value.trim() ? JSON.parse(geometry.value) : null
                };
                const saved = zone.id
                    ? await request('/zones/' + zone.id, 'PUT', { ...body, version: zone.version })
                    : await request('/zones', 'POST', body);
                article.replaceWith(renderZone(saved));
                message.textContent = saved.name + ' · сохранено.';
            } catch (error) {
                showError(error, 'Не удалось сохранить зону. Проверьте формат адресных правил и границы.');
            } finally {
                button.disabled = false;
            }
        });
        return article;
    }

    function showSettings(data) {
        settingsVersion = data.version;
        settings.elements.enabled.value = String(data.enabled);
        settings.elements.freeFromRsd.value = data.freeFromRsd ?? '';
    }

    function showPromotion(data, availableZones) {
        promotionVersion = data.version;
        promotionForm.elements.enabled.value = String(data.enabled);
        promotionForm.elements.startsOn.value = data.startsOn;
        promotionForm.elements.endsOn.value = data.endsOn;
        const rateRows = promotionPanel.querySelector('[data-promotion-rates]');
        const rateTemplate = promotionPanel.querySelector('[data-promotion-zone]');
        rateRows.replaceChildren(...availableZones.filter(zone => data.zoneIds.includes(zone.id)).map(zone => {
            const row = rateTemplate.content.firstElementChild.cloneNode(true);
            row.dataset.zoneId = zone.id;
            row.querySelector('legend').textContent = zone.name;
            const enabled = row.querySelector('[data-promotion-zone-enabled]');
            const first = row.querySelector('[data-promotion-first]');
            const repeat = row.querySelector('[data-promotion-repeat]');
            enabled.checked = Boolean(data.rates[zone.id]);
            first.value = data.rates[zone.id]?.first ?? 0;
            repeat.value = data.rates[zone.id]?.repeat ?? 0;
            const update = () => { first.disabled = repeat.disabled = !enabled.checked; };
            enabled.addEventListener('change', update);
            update();
            return row;
        }));
        promotionPanel.querySelector('[data-promotion-status]').textContent = !data.ready
            ? 'Подключите адресный реестр, чтобы включить акцию.'
            : data.unreviewedOrders.length ? 'Проверьте адреса прошлых бесплатных доставок перед включением акции.' : '';
    }

    promotionForm?.addEventListener('submit', async event => {
        event.preventDefault();
        const button = promotionForm.querySelector('button');
        const notice = promotionPanel.querySelector('[data-promotion-status]');
        const { enabled, startsOn, endsOn } = promotionForm.elements;
        const rates = {};
        for (const row of promotionForm.querySelectorAll('[data-zone-id]')) {
            if (!row.querySelector('[data-promotion-zone-enabled]').checked) continue;
            rates[row.dataset.zoneId] = { first: row.querySelector('[data-promotion-first]').valueAsNumber,
                repeat: row.querySelector('[data-promotion-repeat]').valueAsNumber };
        }
        button.disabled = true;
        try {
            const saved = await request('/promotion', 'PUT', { version: promotionVersion, enabled: enabled.value === 'true',
                startsOn: startsOn.value, endsOn: endsOn.value, rates });
            promotionVersion = saved.version;
            notice.textContent = 'Настройки акции сохранены.';
        } catch (error) {
            notice.textContent = errorCopy[error.message] ?? 'Не удалось сохранить акцию.';
        } finally {
            button.disabled = false;
        }
    });

    audit?.addEventListener('toggle', async () => {
        if (!audit.open) return;
        const status = audit.querySelector('[data-promotion-audit-status]');
        const list = audit.querySelector('[data-promotion-audit-orders]');
        status.textContent = 'Проверяем историю…';
        try {
            const { orders } = await request('/promotion-history');
            list.replaceChildren(...orders.map(order => {
                const row = document.createElement('li');
                const link = document.createElement('a');
                link.href = '?tab=belgrade-orders&order=' + encodeURIComponent(order.orderNumber);
                link.textContent = 'Сверить адрес заказа №' + order.publicCode;
                row.append(link);
                return row;
            }));
            status.textContent = orders.length ? 'Проверьте адреса этих заказов.' : 'Бесплатных доставок, требующих сверки, нет.';
        } catch {
            status.textContent = 'Не удалось загрузить историю бесплатных доставок.';
        }
    });

    settings.addEventListener('submit', async event => {
        event.preventDefault();
        const button = settings.querySelector('button');
        const freeFrom = settings.elements.freeFromRsd;
        button.disabled = true;
        try {
            showSettings(await request('/settings', 'PUT', {
                enabled: settings.elements.enabled.value === 'true',
                freeFromRsd: freeFrom.value === '' ? null : freeFrom.valueAsNumber,
                version: settingsVersion
            }));
            message.textContent = 'Настройки сохранены.';
        } catch (error) {
            showError(error, 'Не удалось сохранить настройки.');
        } finally {
            button.disabled = false;
        }
    });

    preview.addEventListener('submit', async event => {
        event.preventDefault();
        const button = preview.querySelector('button');
        const { area, street, house, apartment, subtotalRsd, includeDrafts, simulation, simulationDate } = preview.elements;
        button.disabled = true;
        try {
            const result = await request('/preview', 'POST', {
                ...(area.value.trim() && { area: area.value.trim() }),
                ...(apartment?.value.trim() && { apartment: apartment.value.trim() }),
                street: street.value.trim(), house: house.value.trim(),
                subtotalRsd: subtotalRsd.valueAsNumber, includeDrafts: includeDrafts.checked,
                ...(simulation?.value && { simulation: simulation.value, ...(simulationDate?.value && { simulationDate: simulationDate.value }) })
            });
            const zoneName = result.zoneName + (result.zoneState === 'draft' ? ' (черновик)' : '');
            const outcomes = {
                incomplete: 'Проверьте улицу и номер дома.',
                manual: result.reason === 'ambiguous' ? 'Несколько совпадений. Уточните адресные правила.' :
                    'Тариф для этого адреса нужно согласовать вручную.',
                unavailable: result.reason === 'zone_disabled' ? zoneName + ' · только самовывоз.' :
                    'Доставка отключена. Доступен самовывоз.',
                quoted: zoneName + ' · доставка ' + result.deliveryFeeRsd + ' RSD · итого ' + result.totalRsd + ' RSD.'
            };
            const distance = Number.isInteger(result.routeDistanceMetres)
                ? ' Маршрут — ' + new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 })
                    .format(result.routeDistanceMetres / 1000) + ' км.'
                : '';
            const promotion = { promotion_first: ' Первый заказ по адресу.', promotion_repeat: ' Повторный заказ по адресу.' };
            const testLabel = result.simulation === 'first' ? 'Тест первого заказа. ' :
                result.simulation === 'repeat' ? 'Тест повторного заказа. ' : '';
            previewResult.textContent = testLabel + outcomes[result.kind] + (promotion[result.rateReason] ?? '') + distance;
        } catch {
            previewResult.textContent = 'Не удалось рассчитать. Проверьте адрес и сумму.';
        } finally {
            button.disabled = false;
        }
    });

    add.addEventListener('click', () => {
        const draft = renderZone({ name: '', feeRsd: 0, displayOrder: 0, state: 'draft', rules: [] });
        zones.prepend(draft);
        draft.querySelector('input').focus();
    });

    window.AdminBelgradeDelivery = {
        async load(fetchApi) {
            api = fetchApi;
            add.disabled = settings.querySelector('button').disabled = true;
            message.textContent = 'Загрузка…';
            try {
                const config = await request();
                showSettings(config.settings);
                zones.replaceChildren(...config.zones.map(renderZone));
                add.disabled = settings.querySelector('button').disabled = false;
                message.textContent = '';
                if (promotionForm) {
                    try {
                        showPromotion(await request('/promotion'), config.zones);
                        promotionForm.querySelector('button').disabled = false;
                    } catch {
                        promotionPanel.querySelector('[data-promotion-status]').textContent = 'Не удалось загрузить акцию.';
                    }
                }
            } catch {
                message.textContent = 'Не удалось загрузить зоны доставки.';
            }
        }
    };
})();
