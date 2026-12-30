'use strict';
const common = require('../common');

describe('DOM test environment', function () {
    it('restores browser properties changed by a test', function () {
        const originalOpen = window.open;
        const originalLanguage = navigator.language;
        const originalCreateObjectUrl = Object.getOwnPropertyDescriptor(window.URL, 'createObjectURL');

        window.open = function () {};
        window.customTestValue = true;
        window.onload = function () {};
        document.customTestValue = true;
        Object.defineProperty(navigator, 'language', {value: 'xx', configurable: true});
        window.URL.createObjectURL = function () { return 'blob:test'; };

        cleanup();

        assert.strictEqual(window.open, originalOpen);
        assert.strictEqual(Object.hasOwn(window, 'customTestValue'), false);
        assert.strictEqual(window.onload, null);
        assert.strictEqual(Object.hasOwn(document, 'customTestValue'), false);
        assert.strictEqual(navigator.language, originalLanguage);
        assert.deepStrictEqual(Object.getOwnPropertyDescriptor(window.URL, 'createObjectURL'), originalCreateObjectUrl);
    });

    it('restores Node globals and console methods mocked by a test', function () {
        const originalFetch = globalThis.fetch;
        const originalError = console.error;

        globalThis.fetch = function () { return Promise.resolve({}); };
        console.error = function () {};
        cleanup();

        assert.strictEqual(globalThis.fetch, originalFetch);
        assert.strictEqual(console.error, originalError);
    });

    it('resets the document, its root attributes, cookies and URL', function () {
        document.documentElement.setAttribute('lang', 'fa');
        document.documentElement.className = 'hidden';
        cleanup('<body><p id="content">content</p></body>', {
            url: 'https://privatebin.net/?test=1',
            userAgent: 'PrivateBin test'
        });
        assert.strictEqual(document.getElementById('content').textContent, 'content');
        assert.strictEqual(document.documentElement.hasAttribute('lang'), false);
        assert.strictEqual(document.documentElement.hasAttribute('class'), false);
        assert.strictEqual(location.href, 'https://privatebin.net/?test=1');
        assert.strictEqual(navigator.userAgent, 'PrivateBin test');

        document.cookie = 'lang=en; Secure';
        assert.strictEqual(document.cookie, 'lang=en');
        document.documentElement.setAttribute('dir', 'rtl');
        cleanup();

        assert.strictEqual(document.documentElement.outerHTML,
            '<html><head><meta charset="utf-8"></head><body></body></html>');
        assert.strictEqual(location.href, 'about:blank');
        assert.notStrictEqual(navigator.userAgent, 'PrivateBin test');
        cleanup('', {url: 'https://privatebin.net/'});
        assert.strictEqual(document.cookie, '');
    });

    it('removes window and document listeners on reset', function () {
        let calls = 0;
        window.addEventListener('privatebin-test', function () { ++calls; }, true);
        document.addEventListener('privatebin-document-test', function () { ++calls; });
        window.dispatchEvent(new window.Event('privatebin-test'));
        document.dispatchEvent(new window.Event('privatebin-document-test'));
        assert.strictEqual(calls, 2);

        cleanup();
        window.dispatchEvent(new window.Event('privatebin-test'));
        document.dispatchEvent(new window.Event('privatebin-document-test'));
        assert.strictEqual(calls, 2);
    });

    it('supports reversible stubs on arbitrary objects', function () {
        assert.strictEqual(typeof common.stub, 'function');
        const target = Object.defineProperties({}, {
            accessor: {get() { return 'original'; }, configurable: true}
        });
        const descriptor = Object.getOwnPropertyDescriptor(target, 'accessor');

        const restore = common.stub(target, 'accessor', 'first');
        common.stub(target, 'accessor', 'second');
        restore();
        assert.deepStrictEqual(Object.getOwnPropertyDescriptor(target, 'accessor'), descriptor);

        common.stub(target, 'added', 1);
        cleanup();
        assert.strictEqual(Object.hasOwn(target, 'added'), false);

        const restoreOld = common.stub(target, 'added', 2);
        cleanup();
        common.stub(target, 'added', 3);
        restoreOld();
        assert.strictEqual(target.added, 3);
    });

    it('provides the test crypto implementation and base64 helpers', function () {
        assert.strictEqual(typeof common.enableCrypto, 'function');
        common.enableCrypto();
        assert.ok(window.crypto instanceof WebCrypto);
        assert.strictEqual(global.atob, common.atob);
        assert.strictEqual(global.btoa, common.btoa);
    });

    it('cancels pending timers when the environment is reset', async function () {
        let calls = 0;
        const callback = function () { ++calls; };
        setTimeout(callback, 5);
        const interval = setInterval(callback, 1000);
        window.setTimeout(callback, 5);
        window.setInterval(callback, 1000);
        const cleared = setTimeout(callback, 5);
        clearTimeout(cleared);

        cleanup();

        const args = await new Promise(resolve => setTimeout((value) => resolve(value), 15, 'ok'));
        clearInterval(interval);
        assert.strictEqual(args, 'ok');
        assert.strictEqual(calls, 0);
    });

    describe('automatic Mocha teardown', function () {
        const originalFetch = globalThis.fetch;
        const originalOpen = window.open;

        it('leaves changes behind for the runner to clean up', function () {
            document.body.innerHTML = '<div id="leftover"></div>';
            window.open = function () {};
            globalThis.fetch = function () {};
        });

        it('starts the next test with a clean environment', function () {
            assert.strictEqual(document.getElementById('leftover'), null);
            assert.strictEqual(globalThis.fetch, originalFetch);
            assert.strictEqual(window.open, originalOpen);
            assert.strictEqual(document.documentElement.innerHTML,
                '<head><meta charset="utf-8"></head><body></body>');
        });
    });
});
