/* Shared by recipe, category and ingredient review views. No rating mutations. */
(function () {
    'use strict';
    const states = new Map();
    const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const user = () => Auth.getUser();
    const notice = text => { if (typeof showToast === 'function') showToast(text); };
    const button = (action, label, id = '') => `<button type="button" class="discussion-button" data-discussion-action="${action}" data-comment-id="${id}">${label}</button>`;
    const date = value => esc(new Date(value).toLocaleString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }));

    function replyText(review, text, senderUserId, replyToName = null) {
        const value = String(text ?? '');
        const recipient = senderUserId && senderUserId === review.userId ? replyToName : review.authorName;
        const name = typeof recipient === 'string' ? recipient.trim() : '';
        if (!name) return esc(value);
        // Keep an existing typed greeting intact and emphasize its name once.
        const leading = value.slice(0, name.length);
        if (leading.toLocaleLowerCase('ru-RU') === name.toLocaleLowerCase('ru-RU') && /^[,:!]/.test(value.slice(name.length))) {
            return `<strong class="discussion-recipient">${esc(leading)}</strong>${esc(value.slice(name.length))}`;
        }
        return `<strong class="discussion-recipient">${esc(name)}</strong>, ${esc(value)}`;
    }

    function replyRecipient(review) {
        return user()?.id === review.userId ? review.followupName : review.authorName;
    }

    function like(type, id, item) {
        const active = item?.likedByCurrentUser === true;
        const label = Auth.isLoggedIn() ? (active ? 'Убрать лайк' : 'Поставить лайк') : 'Войти, чтобы поставить лайк';
        const count = Math.max(0, Number(item?.likeCount) || 0);
        return `<button type="button" class="discussion-like${active ? ' is-active' : ''}" data-discussion-action="like" data-like-type="${type}" data-like-id="${Number(id)}" aria-pressed="${active}" aria-label="${label}, лайков: ${count}"><span class="discussion-like-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21.2l7.8-7.7 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg></span><span class="discussion-like-count">${count}</span></button>`;
    }

    function animateLike(control) {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        control?.querySelector('.discussion-like-icon')?.animate([
            { transform: 'scale(1)' },
            { transform: 'scale(1.35)', offset: 0.35 },
            { transform: 'scale(0.94)', offset: 0.7 },
            { transform: 'scale(1)' },
        ], { duration: 380, easing: 'ease-out' });
    }

    function legacy(review) {
        if (!review.reply) return '';
        return message({ ...review.reply, isAuthor: true, author: 'Юлия Воронова' }, { review }, true);
    }

    function authorBadge() {
        return '<span class="discussion-author-badge"><span class="discussion-author-badge-full">Автор Умной тарелки</span><span class="discussion-author-badge-short">Автор</span></span>';
    }

    function message(comment, state, isLegacy = false) {
        const own = user()?.id === comment.userId;
        const admin = user()?.role === 'admin';
        const avatar = comment.isAuthor ? 'images/YV-blog.webp' : comment.avatar;
        return `<article class="discussion-message"${isLegacy ? '' : ` data-comment-id="${Number(comment.id)}"`}>
            <div class="discussion-meta">
                ${avatar ? `<img class="discussion-avatar" src="${esc(avatar)}" alt="" loading="lazy" data-review-avatar-fallback><span class="discussion-initial" style="display:none">${esc(comment.author.charAt(0))}</span>` : `<span class="discussion-initial">${esc(comment.author.charAt(0))}</span>`}
                <strong>${comment.isAuthor ? 'Юлия Воронова' : esc(comment.author)}</strong>
                ${comment.isAuthor ? authorBadge() : comment.userId === state.review.userId ? '<span class="discussion-origin">Автор отзыва</span>' : ''}
                <time datetime="${esc(comment.createdAt)}">${date(comment.createdAt)}</time>
            </div>
            <div class="discussion-text">${replyText(state.review, comment.text, comment.userId, comment.replyToName)}</div>
            <div class="discussion-actions">${like(isLegacy ? 'reply' : 'comment', isLegacy ? state.review.id : comment.id, comment)}${!isLegacy && own ? button('edit', 'Редактировать', Number(comment.id)) : ''}${!isLegacy && (own || admin) ? button('delete', 'Удалить', Number(comment.id)) : ''}</div>
        </article>`;
    }

    function messages(state) {
        const items = state.comments.map(comment => ({ at: comment.createdAt, id: comment.id, html: message(comment, state) }));
        if (state.review.reply) items.push({ at: state.review.reply.createdAt, id: 0, html: state.legacyHtml });
        return items.sort((a, b) => new Date(a.at) - new Date(b.at) || a.id - b.id).map(item => item.html).join('');
    }

    function render(review, { canLeaveReview = false } = {}) {
        const comments = Array.isArray(review.comments) ? review.comments : [];
        const state = { review, comments: [...comments], count: Number(review.commentCount) || comments.length,
            legacyHtml: legacy(review),
            after: comments.at(-1)?.id || 0, hasMore: Number(review.commentCount) > comments.length };
        states.set(Number(review.id), state);
        const ownReview = user()?.id === review.userId;
        const recipient = replyRecipient(review);
        const replyLabel = recipient ? `Ответить участнику «${esc(recipient)}»` : ownReview ? 'Ответить в обсуждении' : 'Ответить на отзыв';
        return `${window.ReviewPhotos ? ReviewPhotos.markup(review) : ''}<section class="review-discussion" data-discussion-id="${Number(review.id)}" aria-label="Обсуждение отзыва">
            <div class="discussion-review-like">${like('review', review.id, review)}</div>
            <div class="discussion-messages">${messages(state)}</div>
            <div class="discussion-actions">
                <button type="button" class="discussion-button discussion-more" data-discussion-action="more"${state.hasMore ? '' : ' hidden'}>Показать ещё сообщения</button>
                ${Auth.isLoggedIn() ? button('open', replyLabel) : `<a class="discussion-button" href="${esc(Auth._loginUrl())}">Войти, чтобы ответить на отзыв</a>`}
            </div>
            <form class="discussion-form" hidden>
                ${user()?.role === 'admin' ? `<label class="discussion-identity">Ответить от имени
                    <select class="discussion-identity-select" name="identity">
                        <option value="self">Мой аккаунт</option>
                        <option value="yulia">Юлия Воронова</option>
                    </select>
                </label>` : ''}
                <label><span class="discussion-reply-label">${recipient ? `Ответ участнику «${esc(recipient)}»` : 'Сообщение в обсуждении отзыва'}</span><textarea class="discussion-input" maxlength="1000" rows="3" required placeholder="Напишите ответ участнику обсуждения"></textarea></label>
                <div class="discussion-form-footer"><span class="discussion-counter">0 / 1000</span><button class="discussion-send" type="submit">Отправить ответ</button>${button('cancel', 'Отмена')}</div>
                ${canLeaveReview ? `<div class="discussion-own-review">${button('own-review', 'Оставить свой отзыв о рецепте')}</div>` : ''}
                <p class="discussion-error" role="status" aria-live="polite"></p>
            </form>
            <p class="discussion-status" role="status" aria-live="polite"></p>
            <span class="discussion-like-status" role="status" aria-live="polite" aria-atomic="true"></span>
        </section>`;
    }

    function redraw(root, state) {
        root.querySelector('.discussion-messages').innerHTML = messages(state);
        root.querySelector('.discussion-more').hidden = !state.hasMore;
    }

    async function api(url, options) {
        const response = await Auth.api(url, options);
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || 'Не удалось сохранить сообщение. Попробуйте ещё раз.');
        return data;
    }

    function closeForm(root) {
        const form = root.querySelector('form');
        form.hidden = true;
        form.reset();
        delete form.dataset.commentId;
        delete form.dataset.requestId;
        delete form.dataset.requestText;
        delete form.dataset.requestIdentity;
        form.querySelector('.discussion-counter').textContent = '0 / 1000';
        form.querySelector('.discussion-error').textContent = '';
        form.querySelector('.discussion-send').textContent = 'Отправить ответ';
        root.querySelector('[data-discussion-action="open"]')?.focus({ preventScroll: true });
    }

    document.addEventListener('input', event => {
        if (!event.target.matches('.discussion-input')) return;
        const form = event.target.closest('form');
        form.querySelector('.discussion-counter').textContent = event.target.value.length + ' / 1000';
    });

    document.addEventListener('submit', async event => {
        const form = event.target.closest('.discussion-form');
        if (!form) return;
        event.preventDefault();
        const root = form.closest('.review-discussion');
        const state = states.get(Number(root.dataset.discussionId));
        const send = form.querySelector('.discussion-send');
        if (send.disabled) return;
        const text = form.querySelector('textarea').value.trim();
        const identity = form.querySelector('.discussion-identity-select');
        const error = form.querySelector('.discussion-error');
        error.textContent = '';
        if (!text || text.length > 1000) { error.textContent = 'Напишите сообщение: от 1 до 1000 символов'; return; }
        send.disabled = true;
        form.querySelector('textarea').readOnly = true;
        if (identity) identity.disabled = true;
        form.querySelector('[data-discussion-action="cancel"]').disabled = true;
        try {
            const id = Number(form.dataset.commentId);
            if (id) {
                await api('/content/review-comments/' + id, { method: 'PUT', body: JSON.stringify({ text }) });
                const comment = state.comments.find(item => item.id === id);
                if (comment) { comment.text = text; comment.updatedAt = new Date().toISOString(); }
            } else {
                // Reuse the nonce after an uncertain network outcome, so a retry cannot duplicate a post.
                const selectedIdentity = identity?.value || '';
                if (!form.dataset.requestId || form.dataset.requestText !== text || form.dataset.requestIdentity !== selectedIdentity) {
                    form.dataset.requestId = crypto.randomUUID();
                    form.dataset.requestText = text;
                    form.dataset.requestIdentity = selectedIdentity;
                }
                const payload = { text, requestId: form.dataset.requestId };
                if (identity) payload.asAuthor = selectedIdentity === 'yulia';
                const result = await api('/content/reviews/' + state.review.id + '/comments', {
                    method: 'POST', body: JSON.stringify(payload),
                });
                if (!state.comments.some(item => item.id === result.comment.id)) {
                    state.comments.push(result.comment);
                    state.count++;
                }
            }
            redraw(root, state);
            closeForm(root);
            root.querySelector('.discussion-status').textContent = id ? 'Сообщение сохранено' : 'Ответ опубликован';
            notice(id ? 'Сообщение сохранено' : 'Ответ опубликован');
        } catch (err) { error.textContent = err.message || 'Ошибка сети. Попробуйте ещё раз.'; }
        finally {
            send.disabled = false;
            form.querySelector('textarea').readOnly = false;
            if (identity) identity.disabled = false;
            form.querySelector('[data-discussion-action="cancel"]').disabled = false;
        }
    });

    document.addEventListener('click', async event => {
        const control = event.target.closest('[data-discussion-action]');
        if (!control || control.disabled) return;
        const root = control.closest('.review-discussion');
        const state = states.get(Number(root.dataset.discussionId));
        const form = root.querySelector('form');
        const action = control.dataset.discussionAction;
        const id = Number(control.dataset.commentId);
        if (action === 'cancel') { closeForm(root); return; }
        if (action === 'own-review') {
            const reviewForm = root.closest('#reviews-section')?.querySelector('.review-form') || root.closest('#comments-body')?.querySelector('.comments-form:not([hidden])');
            reviewForm?.scrollIntoView({ block: 'center' });
            reviewForm?.querySelector('textarea')?.focus({ preventScroll: true });
            return;
        }
        if (action === 'open' || action === 'edit') {
            if (form.querySelector('.discussion-send').disabled) return;
            if (action === 'edit') {
                const comment = state.comments.find(item => item.id === id);
                if (!comment) return;
                form.dataset.commentId = id;
                form.querySelector('textarea').value = comment.text;
            } else if (form.hidden || form.dataset.commentId) {
                form.reset(); delete form.dataset.commentId;
            }
            const identity = form.querySelector('.discussion-identity');
            if (identity) identity.hidden = action === 'edit';
            const ownReview = form.querySelector('.discussion-own-review');
            if (ownReview) ownReview.hidden = action === 'edit';
            const recipient = replyRecipient(state.review);
            form.querySelector('.discussion-reply-label').textContent = action === 'edit' ? 'Редактировать сообщение' : recipient ? `Ответ участнику «${recipient}»` : 'Сообщение в обсуждении отзыва';
            form.querySelector('.discussion-send').textContent = action === 'edit' ? 'Сохранить' : 'Отправить ответ';
            form.querySelector('.discussion-counter').textContent = form.querySelector('textarea').value.length + ' / 1000';
            form.hidden = false;
            form.querySelector('textarea').focus();
            return;
        }
        control.disabled = true;
        const status = root.querySelector(action === 'like' ? '.discussion-like-status' : '.discussion-status');
        status.textContent = '';
        try {
            if (action === 'more') {
                const data = await api('/content/reviews/' + state.review.id + '/comments?after=' + state.after);
                for (const comment of data.comments) if (!state.comments.some(item => item.id === comment.id)) state.comments.push(comment);
                if (data.comments.length) state.after = data.comments.at(-1).id;
                state.hasMore = data.hasMore;
                redraw(root, state);
            } else if (action === 'delete') {
                const confirmed = typeof showAppConfirm === 'function'
                    ? await showAppConfirm({ title: 'Удалить сообщение?', text: 'Это действие нельзя отменить.', confirmText: 'Удалить', cancelText: 'Отмена', danger: true })
                    : window.confirm('Удалить сообщение?');
                if (!confirmed) return;
                await api('/content/review-comments/' + id, { method: 'DELETE' });
                state.comments = state.comments.filter(item => item.id !== id);
                state.count--;
                if (Number(form.dataset.commentId) === id) closeForm(root);
                redraw(root, state);
                root.querySelector('.discussion-status').textContent = 'Сообщение удалено';
            } else if (action === 'like') {
                if (!Auth.isLoggedIn()) { location.href = Auth._loginUrl(); return; }
                const type = control.dataset.likeType, targetId = Number(control.dataset.likeId);
                const item = type === 'review' ? state.review : type === 'reply' ? state.review.reply : state.comments.find(c => c.id === targetId);
                const data = await api('/content/review-likes/' + type + '/' + targetId, {
                    method: 'PUT', body: JSON.stringify({ active: !item.likedByCurrentUser }),
                });
                Object.assign(item, data);
                control.outerHTML = like(type, targetId, item);
                // Preserve author-reply markup while keeping the next redraw current.
                if (type === 'reply') state.legacyHtml = state.legacyHtml.replace(/<button\b[^>]*data-discussion-action="like"[^>]*>[\s\S]*?<\/button>/, like(type, targetId, item));
                const updatedControl = root.querySelector(`[data-like-type="${type}"][data-like-id="${targetId}"]`);
                updatedControl?.focus({ preventScroll: true });
                if (data.likedByCurrentUser) animateLike(updatedControl);
                status.textContent = data.likedByCurrentUser ? 'Лайк добавлен' : 'Лайк убран';
            }
        } catch (err) {
            status.textContent = err.message || 'Ошибка сети';
            if (action === 'like') notice(status.textContent);
        }
        finally { control.disabled = false; }
    });

    window.ReviewDiscussions = { render, like, replyText };
})();
