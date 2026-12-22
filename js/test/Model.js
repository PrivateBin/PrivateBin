'use strict';
const common = require('../common');
const fc = require('fast-check');

describe('Model', function () {
    describe('getExpirationDefault', function () {
        before(function () {
            PrivateBin.Model.reset();
            globalThis.cleanup();
        });

        it('returns the contents of the element with id "pasteExpiration"', () => {
            fc.assert(fc.property(
                fc.array(fc.string({minLength: 1}), {minLength: 1}),
                fc.string(),
                fc.nat(),
                function (keys, value, key) {
                    keys = keys.map(PrivateBin.Helper.htmlEntities);
                    value = PrivateBin.Helper.htmlEntities(value);
                    // key is checked against the generated array length.
                    // eslint-disable-next-line security/detect-object-injection
                    var content = keys.length > key ? keys[key] : keys[0],
                        contents = '<select id="pasteExpiration" name="pasteExpiration">';
                    keys.forEach(function(item) {
                        contents += '<option value="' + item + '"';
                        if (item === content) {
                            contents += ' selected="selected"';
                        }
                        contents += '>' + value + '</option>';
                    });
                    contents += '</select>';
                    document.body.innerHTML = contents;
                    var result = PrivateBin.Helper.htmlEntities(
                        PrivateBin.Model.getExpirationDefault()
                    );
                    PrivateBin.Model.reset();
                    return content === result;
                }
            ));
        });
    });

    describe('getFormatDefault', function () {
        before(function () {
            PrivateBin.Model.reset();
        });
        after(function () {
            globalThis.cleanup();
        });

        it('returns the contents of the element with id "pasteFormatter"', () => {
            fc.assert(fc.property(
                fc.array(fc.string({minLength: 1}), {minLength: 1}),
                fc.string(),
                fc.nat(),
                function (keys, value, key) {
                    keys = keys.map(PrivateBin.Helper.htmlEntities);
                    value = PrivateBin.Helper.htmlEntities(value);
                    // key is checked against the generated array length.
                    // eslint-disable-next-line security/detect-object-injection
                    var content = keys.length > key ? keys[key] : keys[0],
                        contents = '<select id="pasteFormatter" name="pasteFormatter">';
                    keys.forEach(function(item) {
                        contents += '<option value="' + item + '"';
                        if (item === content) {
                            contents += ' selected="selected"';
                        }
                        contents += '>' + value + '</option>';
                    });
                    contents += '</select>';
                    document.body.innerHTML = contents;
                    var result = PrivateBin.Helper.htmlEntities(
                        PrivateBin.Model.getFormatDefault()
                    );
                    PrivateBin.Model.reset();
                    return content === result;
                }
            ));
        });
    });

    describe('getPasteId', function () {
        this.timeout(30000);
        beforeEach(function () {
            PrivateBin.Model.reset();
        });

        it('returns the query string without separator, if any', () => {
            fc.assert(fc.property(
                common.fcUrl(true, false),
                fc.array(common.fcHexString(), {minLength: 16, maxLength: 16}),
                fc.array(common.fcQueryString()),
                fc.array(common.fcQueryString()),
                function (url, pasteId, queryStart, queryEnd) {
                    if (queryStart.length > 0) {
                        queryStart.push('&');
                    }
                    if (queryEnd.length > 0) {
                        queryEnd.unshift('&');
                    }
                    url.query = queryStart.concat(pasteId, queryEnd);
                    const pasteIdString = pasteId.join(''),
                        clean           = globalThis.cleanup('', {url: common.urlToString(url)});
                    const result = PrivateBin.Model.getPasteId();
                    PrivateBin.Model.reset();
                    clean();
                    return pasteIdString === result;
                }
            ));
        });
        it('throws exception on empty query string', () => {
            fc.assert(fc.property(
                common.fcUrl(true, false),
                function (url) {
                    const clean = globalThis.cleanup('', {url: common.urlToString(url)});
                    let result = false;
                    try {
                        PrivateBin.Model.getPasteId();
                    }
                    catch(err) {
                        result = true;
                    }
                    PrivateBin.Model.reset();
                    clean();
                    return result;
                }
            ));
        });
        it('throws exception on non-hexadecimal document IDs', () => {
            const clean = globalThis.cleanup('', {
                url: 'https://example.com/?gggggggggggggggg#key'
            });
            assert.throws(() => PrivateBin.Model.getPasteId());
            PrivateBin.Model.reset();
            clean();
        });
    });

    describe('hasDeleteToken', function () {
        it('only recognizes an exact query parameter name', () => {
            const cases = [
                ['https://example.com/?abcdefghijklmnop&deletetoken=secret', true],
                ['https://example.com/?abcdefghijklmnop&redirect=deletetoken', false],
                ['https://example.com/?abcdefghijklmnop&notdeletetoken=secret', false]
            ];

            cases.forEach(function (testCase) {
                const clean = globalThis.cleanup('', {url: testCase[0]});
                assert.strictEqual(PrivateBin.Model.hasDeleteToken(), testCase[1]);
                clean();
            });
        });
    });

    describe('getPasteKey', function () {
        this.timeout(30000);
        beforeEach(function () {
            PrivateBin.Model.reset();
        });

        it('throws exception on v1 URLs', () => {
            fc.assert(fc.property(
                common.fcUrl(),
                function (url) {
                    url.fragment = '0OIl'; // any non-base58 string
                    const clean = globalThis.cleanup('', {url: common.urlToString(url)});
                    let result = false;
                    try {
                        PrivateBin.Model.getPasteId();
                    }
                    catch(err) {
                        result = true;
                    }
                    PrivateBin.Model.reset();
                    clean();
                    return result;
                }
            ));
        });
        it('returns the fragment stripped of trailing query parts', () => {
            fc.assert(fc.property(
                common.fcUrl(),
                fc.array(common.fcHashString()),
                function (url, trail) {
                    const fragment = url.fragment.padStart(32, '\u0000');
                    url.fragment = PrivateBin.CryptTool.base58encode(fragment) + '&' + trail.join('');
                    const clean = globalThis.cleanup('', {url: common.urlToString(url)}),
                        result = PrivateBin.Model.getPasteKey();
                    PrivateBin.Model.reset();
                    clean();
                    return fragment === result;
                }
            ));
        });
        it('returns the fragment of a v2 URL', () => {
            fc.assert(fc.property(
                common.fcUrl(),
                function (url) {
                    // base58 strips leading NULL bytes, so the string is padded with these if not found
                    const fragment = url.fragment.padStart(32, '\u0000');
                    url.fragment = PrivateBin.CryptTool.base58encode(fragment);
                    const clean = globalThis.cleanup('', {url: common.urlToString(url)}),
                        result = PrivateBin.Model.getPasteKey();
                    PrivateBin.Model.reset();
                    clean();
                    return fragment === result;
                }
            ));
        });
        it('returns the v2 fragment stripped of trailing query parts', () => {
            fc.assert(fc.property(
                common.fcUrl(),
                fc.array(common.fcHashString()),
                function (url, trail) {
                    // base58 strips leading NULL bytes, so the string is padded with these if not found
                    const fragment = url.fragment.padStart(32, '\u0000');
                    url.fragment = PrivateBin.CryptTool.base58encode(fragment) + '&' + trail.join('');
                    const clean = globalThis.cleanup('', {url: common.urlToString(url)}),
                        result = PrivateBin.Model.getPasteKey();
                    PrivateBin.Model.reset();
                    clean();
                    return fragment === result;
                }
            ));
        });
        it('throws exception on empty fragment of the URL', () => {
            fc.assert(fc.property(
                common.fcUrl(false),
                function (url) {
                    let clean = globalThis.cleanup('', {url: common.urlToString(url)}),
                        result = false;
                    try {
                        PrivateBin.Model.getPasteKey();
                    }
                    catch(err) {
                        result = true;
                    }
                    PrivateBin.Model.reset();
                    clean();
                    return result;
                }
            ));
        });
    });

    describe('getTemplate', function () {
        const fixture = '<div id="templates">' +
                '<template id="commenttemplate">' +
                    '<article class="comment px-2 pb-3">' +
                        '<div class="commentmeta"><span class="nickname">name</span></div>' +
                        '<div class="commentdata">c</div>' +
                        '<button class="btn btn-secondary btn-sm">Reply</button>' +
                    '</article>' +
                '</template>' +
                '<template id="replytemplate">' +
                    '<div class="reply hidden"><input type="text" id="nickname" /></div>' +
                '</template>' +
                '<template id="emptytemplate"></template>' +
                '<div id="divtemplate"><span>legacy prototype</span></div>' +
            '</div>' +
            '<template id="outsidetemplate"><p>outside</p></template>';

        beforeEach(function () {
            PrivateBin.Model.reset();
            document.body.innerHTML = fixture;
            PrivateBin.Model.init();
        });

        after(function () {
            globalThis.cleanup();
        });

        it('returns a copy of the template root element with its runtime ID', () => {
            const element = PrivateBin.Model.getTemplate('comment');
            assert.strictEqual(element.tagName, 'ARTICLE');
            assert.strictEqual(element.id, 'comment');
            assert.strictEqual(element.getAttribute('class'), 'comment px-2 pb-3');
            assert.strictEqual(element.querySelector('span.nickname').textContent, 'name');
            assert.strictEqual(element.querySelector('div.commentdata').textContent, 'c');
            assert.strictEqual(element.querySelector('button').textContent, 'Reply');
        });

        it('returns independent copies of the template', () => {
            const first = PrivateBin.Model.getTemplate('comment'),
                second = PrivateBin.Model.getTemplate('comment'),
                template = document.getElementById('commenttemplate');
            assert.notStrictEqual(first, second);
            assert.strictEqual(first.id, 'comment');
            assert.strictEqual(second.id, 'comment');

            // mutating one copy must not affect the template or later copies
            first.querySelector('span.nickname').textContent = 'changed';
            first.classList.add('mutated');
            const third = PrivateBin.Model.getTemplate('comment');
            assert.notStrictEqual(third, first);
            assert.strictEqual(third.id, 'comment');
            assert.strictEqual(third.querySelector('span.nickname').textContent, 'name');
            assert.ok(!third.classList.contains('mutated'));
            assert.strictEqual(
                template.content.firstElementChild.querySelector('span.nickname').textContent,
                'name'
            );
            assert.ok(!template.content.firstElementChild.classList.contains('mutated'));
        });

        it('keeps template descendants out of document-wide ID lookups', () => {
            assert.strictEqual(document.getElementById('nickname'), null);
            const reply = PrivateBin.Model.getTemplate('reply');
            assert.strictEqual(reply.id, 'reply');
            assert.ok(reply.querySelector('#nickname') !== null);
            // descendants only become findable after inserting a copy
            document.body.appendChild(reply);
            assert.strictEqual(
                document.getElementById('nickname'),
                reply.querySelector('#nickname')
            );
        });

        it('returns null for missing, empty, legacy or misplaced templates', () => {
            assert.strictEqual(PrivateBin.Model.getTemplate('missing'), null);
            assert.strictEqual(PrivateBin.Model.getTemplate('empty'), null);
            assert.strictEqual(PrivateBin.Model.getTemplate('div'), null);
            assert.strictEqual(PrivateBin.Model.getTemplate('outside'), null);
        });

        it('returns the contents of the template with id "[name]template"', () => {
            fc.assert(fc.property(
                fc.array(common.fcAlnumString(), {minLength: 1}),
                fc.array(common.fcA2zString(), {minLength: 1}),
                fc.array(common.fcAlnumString(), {minLength: 1}),
                function (id, element, value) {
                    id = id.join('');
                    element = element.join('');
                    value = value.join('').trim();

                    // <br>, <hr>, <img> and <wbr> tags can't contain strings,
                    // table tags can't be alone, so test with a <p> instead
                    if (['br', 'col', 'hr', 'img', 'tr', 'td', 'th', 'wbr'].indexOf(element) >= 0) {
                        element = 'p';
                    }

                    document.body.innerHTML = (
                        '<div id="templates"><template id="' + id + 'template">' +
                        '<' + element + '>' + value + '</' + element + '></template></div>'
                    );
                    PrivateBin.Model.init();
                    const template = '<' + element + ' id="' + id + '">' + value + '</' + element + '>',
                        templateEl = PrivateBin.Model.getTemplate(id),
                        wrapper = document.createElement('p');
                    assert.ok(templateEl !== null, 'template got found');
                    wrapper.appendChild(templateEl.cloneNode(true));
                    const result = wrapper.innerHTML;
                    PrivateBin.Model.reset();
                    return template === result;
                }
            ));
        });
    });
});
