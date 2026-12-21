import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const categoryPage = fs.readFileSync(path.join(root, 'platform', 'category-page.js'), 'utf8');
const recipePage = fs.readFileSync(path.join(root, 'platform', 'recipe-page.js'), 'utf8');
const discussions = fs.readFileSync(path.join(root, 'platform', 'review-discussions.js'), 'utf8');

describe('recipe review reply UI', () => {
  it('waits for the deleted review to disappear before offering a new one', () => {
    expect(categoryPage).toContain('await loadCommentsFromAPI(commentsRecipeId);');
    expect(categoryPage).toContain('Отзыв удалён. Можно оставить новый.');
    expect(recipePage).toContain('await loadReviews();');
    expect(recipePage).toContain('let _reviewFormMarkup = null;');
    expect(recipePage).toContain('formWrap.innerHTML = _reviewFormMarkup;');
  });

  it('shows public author replies and exposes the admin-only reply action', () => {
    expect(categoryPage).toContain('ReviewDiscussions.render(rv)');
    expect(categoryPage).toContain('data-category-action="submit-review-reply"');
    expect(categoryPage).toContain("Auth.api('/admin/reviews/' + id + '/reply'");
    expect(recipePage).toContain('ReviewDiscussions.render(rv)');
    expect(discussions).toContain('Юлия Воронова');
    expect(discussions).toContain('Автор Умной тарелки');
    expect(discussions).toContain('discussion-author-badge-short');
    expect(discussions).toContain('images/YV-blog.webp');
    expect(recipePage).toContain('data-recipe-action="submit-review-reply"');
    expect(recipePage).toContain("Auth.api('/admin/reviews/' + id + '/reply'");
  });

  it('keeps the recipe reply editor collapsed until an admin asks to edit', () => {
    expect(recipePage).toContain('let _editingReviewReplyId = null;');
    expect(recipePage).toContain('data-recipe-action="open-review-reply-editor"');
    expect(recipePage).toContain('isAdmin && rv.reply && !replyEditor');
    expect(recipePage).toContain('Редактировать ответ Юлии');
    expect(discussions).toContain('name="identity"');
    expect(discussions).toContain("payload.asAuthor = selectedIdentity === 'yulia'");
    expect(recipePage).toContain('data-recipe-action="cancel-review-reply-editor"');
    expect(recipePage).toContain('Сохранить ответ');
    expect(recipePage).toMatch(/_editingReviewReplyId = null;\r?\n\s*await loadReviews\(\);/);
  });

  it('uses shared likes for author replies in both review views', () => {
    for (const source of [recipePage, categoryPage]) {
      expect(source).toContain('ReviewDiscussions.render(rv)');
      expect(source.includes('Полезный ответ')).toBe(false);
      expect(source.includes('/reply-helpful')).toBe(false);
    }
  });
});
