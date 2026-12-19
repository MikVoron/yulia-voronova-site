import fs from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

const source = fs.readFileSync(new URL('../../platform/data-v2.js', import.meta.url), 'utf8');
const code = source.slice(source.indexOf('const RecipeNavigation ='), source.indexOf("document.addEventListener('DOMContentLoaded'", source.indexOf('const RecipeNavigation =')));
const origin = 'https://plate.voronova.online';

function navigate(path, { referrer = '', storage = new Map(), state = null } = {}) {
    let current = new URL(path, origin);
    const location = {
        get href() { return current.href; },
        set href(value) { current = new URL(value, current); },
        toString() { return current.href; }
    };
    const history = { state, replaceState(value) { this.state = value; } };
    let click;
    const document = {
        referrer,
        addEventListener(type, listener) { if (type === 'click') click = listener; }
    };
    const sessionStorage = {
        getItem: key => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, value),
        removeItem: key => storage.delete(key)
    };
    const sandbox = { URL, location, history, document, sessionStorage };
    const navigation = vm.runInNewContext(code + '\nRecipeNavigation;', sandbox);
    function follow(href, attributes = [], modifiers = {}) {
        const link = {
            href: new URL(href, location).href, dataset: {}, target: '',
            hasAttribute: name => attributes.includes(name),
            closest: () => null
        };
        click({ target: { closest: () => link }, button: 0, ...modifiers });
    }
    return { navigation, follow, history, storage, location };
}

describe('recipe navigation context', () => {
    it('preserves catalog filters through a clean linked recipe and return', () => {
        const catalog = navigate('/category.html?cat=mains');
        const context = { from: 'mains', returnTo: 'category.html?cat=mains', filters: { time: 60, free: true, popular: true } };
        catalog.navigation.open('/recipe.html?id=grechotto', context);
        const parent = navigate('/recipe.html?id=grechotto', { referrer: origin + '/category.html?cat=mains', storage: catalog.storage });
        parent.follow('/recipe.html?id=veggie-concentrate', ['data-recipe-parent']);
        const child = navigate('/recipe.html?id=veggie-concentrate', { referrer: origin + '/recipe.html?id=grechotto', storage: catalog.storage });
        expect(child.navigation.context.parentRecipeId).toBe('grechotto');
        expect(child.navigation.parentContext()).toEqual(context);
        child.follow('/recipe.html?id=grechotto', ['data-recipe-return']);
        const returned = navigate('/recipe.html?id=grechotto', { referrer: origin + '/recipe.html?id=veggie-concentrate', storage: catalog.storage });
        expect(returned.navigation.context).toEqual(context);
        returned.navigation.returnTo('category.html?cat=mains');
        expect(JSON.parse(catalog.storage.get('smartplate_recipe_return_filters'))).toEqual({
            target: origin + '/category.html?cat=mains', filters: context.filters
        });
    });

    it('uses the referrer in a new tab and preserves legacy from links', () => {
        const child = navigate('/recipe.html?id=veggie-concentrate', { referrer: origin + '/recipe.html?id=grechotto' });
        expect(child.navigation.context.parentRecipeId).toBe('grechotto');
        expect(navigate('/recipe.html?id=veggie-concentrate').navigation.context).toEqual({});
        expect(navigate('/recipe.html?id=grechotto&from=search&q=test').navigation.context).toEqual({ from: 'search', query: 'test' });
        child.follow('/recipe.html?id=grechotto', ['data-recipe-return'], { ctrlKey: true });
        expect(child.storage.size).toBe(0);
    });
});
