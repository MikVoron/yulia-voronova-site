window.setupAdminDiscounts = function (section, api) {
    const base = '/admin/shop/belgrade/discounts';
    const panel = section.querySelector('#kitchen-discounts');
    const find = selector => panel.querySelector(selector);
    const form = find('[data-personal]');
    const fields = form.elements;
    const status = find(':scope > [role=status]');
    const list = find('[data-list]');
    let page = 0, revision = 0, source, edited;
    function message() {
        if (!edited) fields.message.value = (fields.name.value.trim() ? fields.name.value.trim() + ', спасибо' : 'Спасибо') +
            ', что выбираете мою кухню! Мне очень приятно готовить для вас. В знак благодарности буду рада сделать для вас скидку на любимые блюда.';
    }
    fields.message.oninput = () => { edited = true; };
    fields.name.oninput = message;
    fields.kind.onchange = () => { fields.amount.max = fields.kind.value === 'percent' ? 100 : 198000000; };

    function open(order) {
        section.querySelector('[data-kitchen-tab="discounts"]').click();
        form.reset();
        edited = false;
        source = order?.orderNumber;
        fields.kind.onchange();
        fields.expires.min = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Belgrade' }).format(new Date());
        fields.name.value = order?.customerName || '';
        fields.email.value = order?.email || '';
        fields.phone.value = order?.phone || '';
        fields.phone.readOnly = fields.email.readOnly = !!source;
        find('[data-source]').textContent = source ? 'Заказ №' + (order.publicCode || source) : 'Новая скидка';
        message();
        form.hidden = false;
        (source ? fields.amount : fields.name).focus();
        form.scrollIntoView({block:'nearest'});
    }
    find('[data-new]').onclick = () => open();
    find('[data-cancel]').onclick = () => { form.hidden = true; };
    form.onsubmit = async event => {
        event.preventDefault();
        const button = form.querySelector('[type=submit]');
        if (button.disabled) return;
        const data = Object.fromEntries(new FormData(form));
        for (const key of ['amount','maxUses']) data[key] = Number(data[key]);
        if (source) data.order = source;
        button.disabled = true;
        try {
            const gift = await api(base, { method:'POST', body:data });
            form.hidden = true;
            page = 0;
            await load('Скидка создана. Код ' + gift.code + '. Покупателю ничего не отправлено.');
        } catch (err) {
            status.textContent = err.message === 'INVALID_DISCOUNT' ? 'Проверьте контакты, сумму, дату и текст.' :
                'Не удалось подтвердить создание. Обновите список перед повтором.';
        } finally { button.disabled = false; }
    };
    function card(gift) {
        const article = document.createElement('article');
        article.innerHTML = `<strong></strong><div class="belgrade-order-meta"></div><div></div>
            <details><summary>Текст и контакты</summary><p></p></details><div class="gift-buttons"></div><div role="status"></div>`;
        const [title, meta, code, details, buttons, result] = article.children;
        const label = { active:'Активна', used:'Использована', expired:'Истекла' };
        title.textContent = gift.name + ' · −' + gift.amount + (gift.kind === 'percent' ? '%' : ' RSD') + ' · ' + label[gift.status];
        meta.textContent = 'По ' + gift.expires.split('-').reverse().join('.') + ' · Применений ' + gift.uses + ' из ' + gift.maxUses;
        code.textContent = gift.code;
        details.querySelector('p').textContent = gift.email + ' · ' + gift.phone + ' · ' + gift.message;
        const link = new URL('/belgrade/gift.html#gift=' + gift.code, location.origin).href;
        function button(label, run) {
            const b = document.createElement('button');
            b.className = 'adm-btn';
            b.type = 'button';
            b.textContent = label;
            b.onclick = async () => {
                b.disabled = true;
                try { await run(b); } finally { b.disabled = false; }
            };
            buttons.append(b);
            return b;
        }
        if (gift.status === 'active') {
            const preview = document.createElement('a');
            preview.className = 'adm-btn';
            preview.textContent = 'Посмотреть карточку';
            preview.href = link;
            preview.target = '_blank';
            preview.rel = 'noopener noreferrer';
            buttons.append(preview);
            button('Скопировать ссылку', async () => {
                try { await navigator.clipboard.writeText(link); result.textContent = 'Ссылка скопирована.'; }
                catch { result.textContent = link; }
            });
        }
        for (const [channel, name, where] of [['email','Почта',gift.email],['telegram','Telegram','Telegram покупателя ' + gift.name]]) {
            const sent = gift[channel + 'Sent'];
            if (sent) {
                meta.textContent += ' · ' + name + ' ✓ ' + new Date(sent).toLocaleDateString('ru');
                continue;
            }
            if (gift.status !== 'active' || (channel === 'telegram' && !gift.canTelegram)) continue;
            button(channel === 'email' ? 'Отправить на почту' : 'Отправить в Telegram', async b => {
                if (!confirm('Отправить скидку получателю ' + where + '?')) return;
                try {
                    await api(base + '/' + gift.id + '/send', { method:'POST', body:{channel} });
                    b.remove();
                    await load('Карточка отправлена · ' + where);
                } catch {
                    result.textContent = 'Отправка не подтверждена. Проверьте статус перед повтором.';
                }
            });
        }
        if (!gift.canTelegram && gift.status === 'active') {
            meta.textContent += ' · Для Telegram можно скопировать ссылку';
        }
        return article;
    }

    const promoForm = find('[data-phrase]');
    const feedback = promoForm.querySelector('[role=status]');
    promoForm.onreset = () => { feedback.textContent = ''; promoForm.elements.phrase.readOnly = false; };
    promoForm.onsubmit = async event => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(promoForm));
        data.percent = Number(data.percent);
        data.enabled = data.enabled === 'true';
        const button = promoForm.querySelector('button');
        button.disabled = true;
        try {
            await api(base + '/phrases', { method: 'POST', body: data });
            promoForm.reset();
            feedback.textContent = 'Фраза сохранена.';
            await load();
        } catch {
            feedback.textContent = 'Не удалось сохранить. Проверьте фразу, название и процент.';
        } finally { button.disabled = false; }
    };
    function phraseCard(data) {
        const article = document.createElement('article');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'adm-btn';
        button.textContent = 'Изменить';
        button.onclick = () => {
            promoForm.reset();
            for (const key of ['phrase','label','percent','enabled']) promoForm.elements[key].value = String(data[key]);
            promoForm.elements.phrase.readOnly = true;
            promoForm.elements.label.focus();
        };
        article.append('«' + data.phrase + '» · ' + data.label + ' −' + data.percent + '% · ' +
            (data.enabled ? 'Включена' : 'Отключена'), button);
        return article;
    }

    async function load(notice = '') {
        const version = ++revision;
        status.textContent = notice || 'Загрузка…';
        try {
            const data = await api(base + '?page=' + page);
            if (version !== revision) return;
            find('[data-phrases]').replaceChildren(...(data.phrases || []).map(phraseCard));
            list.replaceChildren(...data.discounts.map(card));
            find('[data-next]').hidden = !data.more;
            find('[data-prev]').hidden = !page;
            status.textContent = notice || (data.discounts.length ? '' : 'Пока нет скидок.');
        } catch {
            if (version === revision) status.textContent = notice + ' Не удалось загрузить список скидок.';
        }
    }
    find('[data-prev]').onclick = () => { page = Math.max(0,page-1); void load(); };
    find('[data-next]').onclick = () => { page++; void load(); };
    find('[data-refresh]').onclick = () => load();
    return { open, load };
};
