'use strict';
const common = require('../common');
const fc = require('fast-check');

describe('Helper', function () {
    describe('PasteFactory', function () {
        it('copies a __proto__ field without changing the paste prototype', function () {
            const paste = PrivateBin.Helper.PasteFactory(
                JSON.parse('{"__proto__":{"polluted":true},"ct":"cipher"}')
            );
            const regularPaste = PrivateBin.Helper.PasteFactory({ct: 'cipher'});

            assert.strictEqual(Object.getPrototypeOf(paste), Object.getPrototypeOf(regularPaste));
            assert.strictEqual(Object.prototype.polluted, undefined);
            assert.ok(Object.prototype.hasOwnProperty.call(paste, '__proto__'));
            assert.strictEqual(paste.ct, 'cipher');
        });
    });

    describe('secondsToHuman', function () {
        it('returns an array with a number and a word', () => {
            fc.assert(fc.property(fc.integer(), function (number) {
                var result = PrivateBin.Helper.secondsToHuman(number);
                return Array.isArray(result) &&
                    result.length === 2 &&
                    result[0] === parseInt(result[0], 10) &&
                    typeof result[1] === 'string';
            }));
        });
        it('returns seconds on the first array position', () => {
            fc.assert(fc.property(fc.integer({max: 59}), function (number) {
                return PrivateBin.Helper.secondsToHuman(number)[0] === number;
            }));
        });
        it('returns seconds on the second array position', () => {
            fc.assert(fc.property(fc.integer({max: 59}), function (number) {
                return PrivateBin.Helper.secondsToHuman(number)[1] === 'second';
            }));
        });
        it('returns minutes on the first array position', () => {
            fc.assert(fc.property(fc.integer({min: 60, max: 3599}), function (number) {
                return PrivateBin.Helper.secondsToHuman(number)[0] === Math.floor(number / 60);
            }));
        });
        it('returns minutes on the second array position', () => {
            fc.assert(fc.property(fc.integer({min: 60, max: 3599}), function (number) {
                return PrivateBin.Helper.secondsToHuman(number)[1] === 'minute';
            }));
        });
        it('returns hours on the first array position', () => {
            fc.assert(fc.property(fc.integer({min: 3600, max: 86399}), function (number) {
                return PrivateBin.Helper.secondsToHuman(number)[0] === Math.floor(number / (60 * 60));
            }));
        });
        it('returns hours on the second array position', () => {
            fc.assert(fc.property(fc.integer({min: 3600, max: 86399}), function (number) {
                return PrivateBin.Helper.secondsToHuman(number)[1] === 'hour';
            }));
        });
        it('returns days on the first array position', () => {
            fc.assert(fc.property(fc.integer({min: 86400, max: 5184000}), function (number) {
                return PrivateBin.Helper.secondsToHuman(number)[0] === Math.floor(number / (60 * 60 * 24));
            }));
        });
        it('returns days on the second array position', () => {
            fc.assert(fc.property(fc.integer({min: 86400, max: 5184000}), function (number) {
                return PrivateBin.Helper.secondsToHuman(number)[1] === 'day';
            }));
        });
        // max safe integer as per http://ecma262-5.com/ELS5_HTML.htm#Section_8.5
        it('returns months on the first array position', () => {
            fc.assert(fc.property(fc.integer({min: 5184001}), function (number) {
                return PrivateBin.Helper.secondsToHuman(number)[0] === Math.floor(number / (60 * 60 * 24 * 30));
            }));
        });
        it('returns months on the second array position', () => {
            fc.assert(fc.property(fc.integer({min: 5184001}), function (number) {
                return PrivateBin.Helper.secondsToHuman(number)[1] === 'month';
            }));
        });
    });

    // this test is not yet meaningful using jsdom, as it does not contain getSelection support.
    // TODO: This needs to be tested using a browser.
    describe('selectText', function () {
        this.timeout(30000);
        it('selection contains content of given ID', () => {
            fc.assert(fc.property(
                fc.array(fc.array(common.fcAlnumString(), {minLength: 1}), {minLength: 1}),
                fc.array(fc.string(), {minLength: 1}),
                function (ids, contents) {
                    var html = '',
                        result = true,
                        clean = globalThis.cleanup(html);
                    ids.forEach(function(item, i) {
                        // i is bounded by the generated ids array; contents[0] is the fallback.
                        // eslint-disable-next-line security/detect-object-injection
                        html += '<div id="' + item.join('') + '">' + PrivateBin.Helper.htmlEntities(contents[i] || contents[0]) + '</div>';
                    });
                    // TODO: As per https://github.com/tmpvar/jsdom/issues/321 there is no getSelection in jsdom, yet.
                    // Once there is one, uncomment the block below to actually check the result.
                    /*
                    ids.forEach(function(item, i) {
                        PrivateBin.Helper.selectText(item.join(''));
                        result *= (contents[i] || contents[0]) === window.getSelection().toString();
                    });
                    */
                    clean();
                    return Boolean(result);
                }
            ));
        });
    });

    describe('urls2links', function () {
        function getTextAsRenderedHtml(stringContent) {
            const tempDiv = document.createElement('div');
            tempDiv.textContent = stringContent;
            return tempDiv.innerHTML;
        }

        this.timeout(30000);
        before(function () {
            globalThis.cleanup();
        });

        it('ignores non-URL content', () => {
            fc.assert(fc.property(
                fc.string(),
                function (content) {
                    // eslint-disable-next-line no-control-regex
                    content = content.replace(/\r|\f/g, '\n').replace(/\u0000|\u000b/g, '');
                    let clean = globalThis.cleanup();
                    document.body.innerHTML = '<div id="foo"></div>';
                    let e = document.getElementById('foo');
                    e.textContent = content;
                    PrivateBin.Helper.urls2links(e);
                    let result = e.textContent;
                    clean();
                    return content === result;
                }
            ));
        });
        it('replaces URLs with anchors', () => {
            fc.assert(fc.property(
                fc.string(),
                common.fcUrl(),
                fc.array(common.fcHashString()),
                fc.string(),
                function (prefix, url, fragment, postfix) {
                    // eslint-disable-next-line no-control-regex
                    prefix = prefix.replace(/\r|\f/g, '\n').replace(/\u0000|\u000b/g, '');
                    // eslint-disable-next-line no-control-regex
                    postfix  = ' ' + postfix.replace(/\r/g, '\n').replace(/\u0000/g, '');
                    url.fragment = fragment.join('');
                    let urlString = common.urlToString(url),
                        clean = globalThis.cleanup();
                    document.body.innerHTML = '<div id="foo"></div>';
                    let e = document.getElementById('foo');

                    // special cases: When the query string and fragment imply the beginning of an HTML entity, eg. &#0 or &#x
                    if (
                        url.query[-1] === '&' &&
                        (parseInt(url.fragment.charAt(0), 10) >= 0 || url.fragment.charAt(0) === 'x')
                    ) {
                        url.query.pop();
                        urlString = common.urlToString(url);
                        postfix = '';
                    }
                    e.textContent = prefix + urlString + postfix;
                    PrivateBin.Helper.urls2links(e);

                    let result = e.innerHTML;
                    clean();

                    urlString = getTextAsRenderedHtml(urlString);
                    const expected = getTextAsRenderedHtml(prefix) + '<a href="' + urlString + '" target="_blank" rel="nofollow noopener noreferrer">' + urlString + '</a>' + getTextAsRenderedHtml(postfix);
                    const expectedElement = document.createElement('div');
                    expectedElement.innerHTML = expected;
                    return expectedElement.innerHTML === result;
                }
            ));
        });
        it('replaces magnet links with anchors', () => {
            fc.assert(fc.property(
                fc.string(),
                fc.array(common.fcQueryString()),
                fc.string(),
                function (prefix, query, postfix) {
                    // eslint-disable-next-line no-control-regex
                    prefix = prefix.replace(/\r|\f/g, '\n').replace(/\u0000|\u000b/g, '');
                    // eslint-disable-next-line no-control-regex
                    postfix = ' ' + postfix.replace(/\r/g, '\n').replace(/\u0000/g, '');
                    let url  = 'magnet:?' + query.join('').replace(/^&+|&+$/gm, ''),
                        clean = globalThis.cleanup();
                    document.body.innerHTML = '<div id="foo"></div>';
                    let e = document.getElementById('foo');
                    e.textContent = prefix + url + postfix;
                    PrivateBin.Helper.urls2links(e);
                    let result = e.innerHTML;
                    clean();
                    url = getTextAsRenderedHtml(url);
                    const expected = getTextAsRenderedHtml(prefix) + '<a href="' + url + '" target="_blank" rel="nofollow noopener noreferrer">' + url + '</a>' + getTextAsRenderedHtml(postfix);
                    const expectedElement = document.createElement('div');
                    expectedElement.innerHTML = expected;
                    return expectedElement.innerHTML === result;
                }
            ));
        });

        it('strips highlighter classes in strict mode', function () {
            const clean = globalThis.cleanup();
            document.body.innerHTML = '<div id="foo"></div>';
            const e = document.getElementById('foo');
            e.innerHTML = '<ol class="linenums"><li class="L0"><span class="kwd">foo</span></li></ol>' +
                '<a href="mailto:user@example.com" class="kwd">bar</a>';
            PrivateBin.Helper.urls2links(e);
            const result = e.innerHTML;
            clean();
            assert.strictEqual(
                result,
                'foo<a href="mailto:user@example.com" target="_blank" rel="nofollow noopener noreferrer">bar</a>'
            );
        });

        describe('with syntax highlighter output', function () {
            function urls2linksNonStrict(html) {
                const clean = globalThis.cleanup();
                document.body.innerHTML = '<div id="foo"></div>';
                const e = document.getElementById('foo');
                e.innerHTML = html;
                PrivateBin.Helper.urls2links(e, false);
                const result = e.innerHTML;
                clean();
                return result;
            }

            it('keeps its lists, spans and classes', function () {
                const lineItems = ['L0', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9']
                    .map(c => '<li class="' + c + '">' + c + '</li>')
                    .join('');
                const tokenSpans = ['atn', 'atv', 'com', 'dec', 'kwd', 'lit', 'nocode', 'pln', 'pun', 'src', 'str', 'tag', 'typ']
                    .map(c => '<span class="' + c + '">' + c + '</span>')
                    .join('');
                const html = '<ol class="linenums">' + lineItems + '<li>' + tokenSpans + '</li></ol>';
                assert.strictEqual(urls2linksNonStrict(html), html);
            });

            it('converts URLs to links', function () {
                assert.strictEqual(
                    urls2linksNonStrict('<span class="str">https://example.com/</span>'),
                    '<span class="str"><a href="https://example.com/" target="_blank" rel="nofollow noopener noreferrer">https://example.com/</a></span>'
                );
            });

            it('removes classes not set by the highlighter', function () {
                assert.strictEqual(
                    urls2linksNonStrict('<span class="kwd alert position-fixed L10 Xkwd">foo</span>'),
                    '<span class="kwd">foo</span>'
                );
                assert.strictEqual(
                    urls2linksNonStrict('<span class="alert position-fixed">foo</span>'),
                    '<span>foo</span>'
                );
                assert.strictEqual(
                    urls2linksNonStrict(
                        '<ol class="linenums kwd L0 alert"><li class="L0 linenums kwd alert">' +
                        '<span class="kwd linenums L0 alert">foo</span></li></ol>'
                    ),
                    '<ol class="linenums"><li class="L0"><span class="kwd">foo</span></li></ol>'
                );
                assert.strictEqual(
                    urls2linksNonStrict('<a href="mailto:user@example.com" class="kwd linenums L0 alert">foo</a>'),
                    '<a href="mailto:user@example.com" target="_blank" rel="nofollow noopener noreferrer">foo</a>'
                );
            });

            it('does not add classes to the page that have to be removed', function () {
                const clean = globalThis.cleanup();
                document.body.innerHTML = '<div id="foo"></div>';
                const e = document.getElementById('foo');
                e.innerHTML = '<span class="kwd alert position-fixed">foo</span>';
                const observer = new window.MutationObserver(function () {});
                observer.observe(e, {attributes: true, attributeFilter: ['class'], subtree: true});
                PrivateBin.Helper.urls2links(e, false);
                const changes = observer.takeRecords();
                observer.disconnect();
                const result = e.innerHTML;
                clean();
                assert.strictEqual(changes.length, 0);
                assert.strictEqual(result, '<span class="kwd">foo</span>');
            });

            it('removes classes of the prettify themes it does not set', function () {
                assert.strictEqual(
                    urls2linksNonStrict('<span class="kwd clo fun opn var">foo</span>'),
                    '<span class="kwd">foo</span>'
                );
            });

            it('removes other attributes', function () {
                assert.strictEqual(
                    urls2linksNonStrict(
                        '<span id="foo" style="position:fixed" onclick="alert(1)" title="bar" ' +
                        'aria-hidden="true" data-bs-toggle="modal" data-bs-target="#passwordmodal">baz</span>'
                    ),
                    '<span>baz</span>'
                );
            });

            it('removes other elements', function () {
                assert.strictEqual(
                    urls2linksNonStrict(
                        '<img src="x" onerror="alert(1)"><script>alert(2)</script><style>*{display:none}</style>' +
                        '<form><input></form><iframe src="https://example.com/"></iframe><svg><circle></circle></svg>' +
                        '<div>foo</div><b>bar</b>'
                    ),
                    'foobar'
                );
            });

            it('removes unsafe URLs', function () {
                const result = urls2linksNonStrict('<a href="javascript:alert(1)">foo</a>');
                // eslint-disable-next-line no-script-url
                assert.ok(!result.includes('javascript:'), result);
                assert.ok(result.includes('foo'), result);
            });
        });
    });

    describe('sprintf', function () {
        it('replaces %s in strings with first given parameter', () => {
            fc.assert(fc.property(
                fc.string(),
                fc.array(fc.string(), {minLength: 1}),
                fc.string(),
                function (prefix, params, postfix) {
                    prefix    =    common.removePlaceholders(prefix);
                    params[0] = common.removePlaceholders(params[0]);
                    postfix   =   common.removePlaceholders(postfix);
                    var result = prefix + params[0] + postfix;
                    params.unshift(prefix + '%s' + postfix);
                    return result === PrivateBin.Helper.sprintf.apply(this, params);
                }
            ));
        });
        it('replaces %d in strings with first given parameter', () => {
            fc.assert(fc.property(
                fc.string(),
                fc.array(fc.nat(), {minLength: 1}),
                fc.string(),
                function (prefix, params, postfix) {
                    prefix  =  common.removePlaceholders(prefix);
                    postfix = common.removePlaceholders(postfix);
                    var result = prefix + params[0] + postfix;
                    params.unshift(prefix + '%d' + postfix);
                    return result === PrivateBin.Helper.sprintf.apply(this, params);
                }
            ));
        });
        it('replaces %d in strings with 0 if first parameter is not a number', () => {
            fc.assert(fc.property(
                fc.string(),
                fc.array(fc.falsy(), {minLength: 1}),
                fc.string(),
                function (prefix, params, postfix) {
                    prefix  =  common.removePlaceholders(prefix);
                    postfix = common.removePlaceholders(postfix);
                    var result = prefix + '0' + postfix;
                    params.unshift(prefix + '%d' + postfix);
                    return result === PrivateBin.Helper.sprintf.apply(this, params);
                }
            ));
        });
        it('replaces %d and %s in strings in order', () => {
            fc.assert(fc.property(
                fc.string(),
                fc.nat(),
                fc.string(),
                fc.string(),
                fc.string(),
                function (prefix, uint, middle, string, postfix) {
                    prefix  =  common.removePlaceholders(prefix);
                    middle  =  common.removePlaceholders(middle);
                    postfix = common.removePlaceholders(postfix);
                    var params = [prefix + '%d' + middle + '%s' + postfix, uint, string],
                        result = prefix + uint + middle + string + postfix;
                    return result === PrivateBin.Helper.sprintf.apply(this, params);
                }
            ));
        });
        it('replaces %d and %s in strings in reverse order', () => {
            fc.assert(fc.property(
                fc.string(),
                fc.nat(),
                fc.string(),
                fc.string(),
                fc.string(),
                function (prefix, uint, middle, string, postfix) {
                    prefix  =  common.removePlaceholders(prefix);
                    middle  =  common.removePlaceholders(middle);
                    postfix = common.removePlaceholders(postfix);
                    var params = [prefix + '%s' + middle + '%d' + postfix, string, uint],
                        result = prefix + string + middle + uint + postfix;
                    return result === PrivateBin.Helper.sprintf.apply(this, params);
                }
            ));
        });
    });

    describe('getCookie', function () {
        this.timeout(30000);
        before(function () {
            globalThis.cleanup();
        });

/* TODO test fails since jsDOM version 17 - document.cookie remains empty
        it('returns the requested cookie', () => {
            fc.assert(fc.property(
                fc.array(fc.array(common.fcAlnumString(), {minLength: 1}), {minLength: 1}),
                fc.array(fc.array(common.fcAlnumString(), {minLength: 1}), {minLength: 1}),
                function (labels, values) {
                    let selectedKey = '', selectedValue = '';
                    const clean = globalThis.cleanup();
                    labels.forEach(function(item, i) {
                        const key = item.join(''),
                            value = (values[i] || values[0]).join('');
                        document.cookie = key + '=' + value;
                        if (Math.random() < 1 / i || selectedKey === key)
                        {
                            selectedKey = key;
                            selectedValue = value;
                        }
                    });
                    const result = PrivateBin.Helper.getCookie(selectedKey);
                    PrivateBin.Helper.reset();
                    clean();
                    return result === selectedValue;
                }
            ));
        }); */
    });

    describe('baseUri', function () {
        this.timeout(30000);
        it('returns the URL without query & fragment', () => {
            fc.assert(fc.property(
                common.fcSchemas(false),
                common.fcUrl(),
                function (schema, url) {
                    url.schema = schema;
                    const fullUrl = common.urlToString(url);
                    delete(url.query);
                    delete(url.fragment);
                    PrivateBin.Helper.reset();
                    const expected = common.urlToString(url),
                        clean = globalThis.cleanup('', {url: fullUrl}),
                        result = PrivateBin.Helper.baseUri();
                    clean();
                    return expected === result;
                }
            ));
        });
    });

    describe('htmlEntities', function () {
        before(function () {
            globalThis.cleanup();
        });

        it('removes all HTML entities from any given string', () => {
            fc.assert(fc.property(
                fc.string(),
                function (string) {
                    var result = PrivateBin.Helper.htmlEntities(string);
                    return !(/[<>]/.test(result)) && !(string.indexOf('&') > -1 && !(/&amp;/.test(result)));
                }
            ));
        });
    });

    describe('formatBytes', function () {
        it('returns 0 B for 0 bytes', function () {
            return PrivateBin.Helper.formatBytes(0) === '0 B';
        });

        it('formats bytes < 1000 as B', function () {
            return PrivateBin.Helper.formatBytes(500) === '500 B';
        });

        it('formats kilobytes correctly', function () {
            return PrivateBin.Helper.formatBytes(1500) === '1.5 kB';
        });

        it('formats megabytes correctly', function () {
            return PrivateBin.Helper.formatBytes(2 * 1000 * 1000) === '2 MB';
        });

        it('formats gigabytes correctly', function () {
            return PrivateBin.Helper.formatBytes(3.45 * 1000 * 1000 * 1000) === '3.45 GB';
        });

        it('formats terabytes correctly', function () {
            return PrivateBin.Helper.formatBytes(1.75 * 1000 ** 4) === '1.75 TB';
        });

        it('formats petabytes correctly', function () {
            return PrivateBin.Helper.formatBytes(1.5 * 1000 ** 5) === '1.5 PB';
        });

        it('formats exabytes correctly', function () {
            return PrivateBin.Helper.formatBytes(1.2345 * 1000 ** 6).startsWith('1.23 EB');
        });

        it('formats yottabytes correctly', function () {
            return PrivateBin.Helper.formatBytes(1.23 * 1000 ** 8).startsWith('1.23 YB');
        });

        it('rounds to two decimal places', function () {
            return PrivateBin.Helper.formatBytes(1234567) === '1.23 MB';
        });
    });


    describe('setIcon', function () {
        afterEach(function () {
            cleanup();
        });

        it('points the icon reference of an element to the given icon', function () {
            fc.assert(fc.property(
                fc.constantFrom('img/bootstrap-icons.svg', '/sub/dir/img/bootstrap-icons.svg', ''),
                common.fcAlnumString(),
                fc.stringMatching(/^[a-z][a-z0-9-]*$/),
                function (sprite, oldIcon, newIcon) {
                    document.body.innerHTML = '<button><svg aria-hidden="true">' +
                        '<use href="' + sprite + '#' + oldIcon + '"></use></svg></button>';
                    const button = document.querySelector('button');
                    assert.strictEqual(PrivateBin.Helper.setIcon(button, newIcon), true);
                    assert.strictEqual(
                        document.querySelector('use').getAttribute('href'),
                        sprite + '#' + newIcon
                    );
                }
            ));
        });

        it('accepts the icon reference itself', function () {
            document.body.innerHTML = '<svg><use href="img/bootstrap-icons.svg#eye"></use></svg>';
            const use = document.querySelector('use');
            assert.strictEqual(PrivateBin.Helper.setIcon(use, 'eye-slash'), true);
            assert.strictEqual(use.getAttribute('href'), 'img/bootstrap-icons.svg#eye-slash');
        });

        it('ignores elements without an icon', function () {
            document.body.innerHTML = '<button>no icon</button>';
            const button = document.querySelector('button');
            assert.strictEqual(PrivateBin.Helper.setIcon(button, 'eye'), false);
            assert.strictEqual(button.outerHTML, '<button>no icon</button>');
        });
    });
});
