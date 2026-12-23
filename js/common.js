'use strict';

// testing prerequisites
global.assert = require('assert');
const fc = require('fast-check');
const { JSDOM } = require('jsdom');
const domKeys = require('jsdom-global/keys').concat('CSS');
const defaultDomHtml = '<head><meta charset="utf-8"></head><body></body>';

// Single JSDOM instance reused across tests: jsdom 31 retains ~1 MB per new
// JSDOM() even after window.close(), so recreating it on every cleanup()
// exhausts Node's default 4 GB heap across property-test runs. Instead, we
// reconfigure the URL, reset the document, remove window/document listeners
// and restore mutated window/navigator properties in place.
const dom = new JSDOM(`<!doctype html><html>${defaultDomHtml}</html>`);
const domWindow = dom.window;
const initialCryptoDescriptor = Object.getOwnPropertyDescriptor(domWindow, 'crypto');
const initialCreateObjectUrlDescriptor = Object.getOwnPropertyDescriptor(domWindow.URL, 'createObjectURL');

let trackedListeners = [];
const originalWindowAddEventListener = domWindow.addEventListener.bind(domWindow);
const originalDocumentAddEventListener = domWindow.document.addEventListener.bind(domWindow.document);
domWindow.addEventListener = function (type, listener, options) {
    trackedListeners.push([domWindow, type, listener, options]);
    return originalWindowAddEventListener(type, listener, options);
};
domWindow.document.addEventListener = function (type, listener, options) {
    trackedListeners.push([domWindow.document, type, listener, options]);
    return originalDocumentAddEventListener(type, listener, options);
};

function syncDomGlobals() {
    for (const key of domKeys) {
        // key comes from the static jsdom-global key list; defineProperty also
        // overrides Node's getter-only globals like navigator.
        // eslint-disable-next-line security/detect-object-injection
        Object.defineProperty(global, key, {
            // eslint-disable-next-line security/detect-object-injection
            value: domWindow[key],
            configurable: true,
            writable: true
        });
    }
    global.document = domWindow.document;
    global.window = domWindow;
    domWindow.console = global.console;
}

// Loads bootstrap into the current jsdom environment. It registers its
// data API event handlers on the document when loaded, so it needs to be
// reloaded on every reset, like privatebin.js.
function loadBootstrap() {
    delete require.cache[require.resolve('./bootstrap-5.3.8')];
    global.bootstrap = domWindow.bootstrap = require('./bootstrap-5.3.8');
}

// Resets the DOM, URL, listeners and reloaded modules between test runs.
// Reloading privatebin.js and bootstrap is necessary because modules close over
// DOM element references in their init() methods and register document listeners.
global.cleanup = function (html = '', options = {}) {
    for (const [target, type, listener, optionsOrCapture] of trackedListeners) {
        target.removeEventListener(type, listener, optionsOrCapture);
    }
    trackedListeners = [];

    if (initialCryptoDescriptor) {
        Object.defineProperty(domWindow, 'crypto', initialCryptoDescriptor);
    }
    if (initialCreateObjectUrlDescriptor) {
        Object.defineProperty(domWindow.URL, 'createObjectURL', initialCreateObjectUrlDescriptor);
    } else {
        delete domWindow.URL.createObjectURL;
    }
    for (const key of Object.keys(Object.getOwnPropertyDescriptors(domWindow.navigator))) {
        // key comes from own property descriptors on navigator.
        // eslint-disable-next-line security/detect-object-injection
        delete domWindow.navigator[key];
    }
    dom.cookieJar.removeAllCookiesSync();
    dom.reconfigure({ url: (options && options.url) || 'about:blank' });
    if (options && typeof options.userAgent === 'string') {
        Object.defineProperty(domWindow.navigator, 'userAgent', {
            value: options.userAgent,
            configurable: true
        });
    }

    domWindow.document.documentElement.innerHTML = html || defaultDomHtml;
    syncDomGlobals();
    loadBootstrap();
    DOMPurify.removeAllHooks();
    delete require.cache[require.resolve('./privatebin')];
    delete require.cache[require.resolve('./legacy')];
    require('./privatebin');
    global.PrivateBin = domWindow.PrivateBin;
    return global.cleanup;
};

syncDomGlobals();
global.fs = require('fs');
global.WebCrypto = require('@peculiar/webcrypto').Crypto;

// application libraries to test
global.zlib = require('./zlib').zlib;
require('./prettify');
global.prettyPrint = window.PR ? window.PR.prettyPrint : function() {};
global.prettyPrintOne = window.PR ? window.PR.prettyPrintOne : function() {};
global.showdown = require('./showdown-2.1.0');
global.DOMPurify = require('./purify-3.4.17');
global.baseX = require('./base-x-5.0.1').baseX;
global.Legacy = require('./legacy').Legacy;
loadBootstrap();
require('./privatebin');
global.PrivateBin = window.PrivateBin;

// internal variables
var a2zString    = ['a','b','c','d','e','f','g','h','i','j','k','l','m',
                    'n','o','p','q','r','s','t','u','v','w','x','y','z'],
    digitString  = ['0','1','2','3','4','5','6','7','8','9'],
    alnumString  = a2zString.concat(digitString),
    hexString    = digitString.concat(['a','b','c','d','e','f']),
    queryString  = alnumString.concat(['+','%','&','.','*','-','_']),
    hashString   = queryString.concat(['!']),
    base64String = alnumString.concat(['+','/','=']).concat(
        a2zString.map(function(c) {
            return c.toUpperCase();
        })
    ),
    schemas = ['ftp','http','https'],
    supportedLanguages = ['ar', 'bg', 'ca', 'co', 'cs', 'de', 'el', 'es', 'et', 'fi', 'fr', 'he', 'hu', 'id', 'it', 'ja', 'jbo', 'lt', 'no', 'nl', 'pl', 'pt', 'oc', 'ru', 'sk', 'sl', 'th', 'tr', 'uk', 'zh', 'zh-tw'],
    mimeTypes = ['image/png', 'application/octet-stream'].concat(Object.keys(require('mime-db'))),
    formats = ['plaintext', 'markdown', 'syntaxhighlighting'];

// common testing helper functions
// as of jsDOM 22 the base64 functions provided in the DOM are more restrictive
// than browser implementation and throw when being passed invalid unicode
// codepoints - as we use these in the encryption with binary data, we need
// these to be character encoding agnostic
exports.atob = function(encoded) {
    return Buffer.from(encoded, 'base64').toString('binary');
};
exports.btoa = function(text) {
    return Buffer.from(text, 'binary').toString('base64');
};

// provides random lowercase characters from a to z
exports.fcA2zString = function() {
    return fc.constantFrom(...a2zString);
};

// removes %s and %d placeholders from a string, including the whole run of
// percent signs before them, so the removal can't create new ones (i.e. %%dd)
exports.removePlaceholders = function(string) {
    return string.replace(/%+(?=[sd])/g, '');
};

// provides random lowercase alpha numeric characters (a to z and 0 to 9)
exports.fcAlnumString = function() {
    return fc.constantFrom(...alnumString);
};

//provides random characters allowed in hexadecimal notation
exports.fcHexString = function() {
    return fc.constantFrom(...hexString);
};

// provides random characters allowed in GET queries
exports.fcQueryString = function() {
    return fc.constantFrom(...queryString);
};

// provides random characters allowed in hash queries
exports.fcHashString = function() {
    return fc.constantFrom(...hashString);
};

// provides random characters allowed in base64 encoded strings
exports.fcBase64String = function() {
    return fc.constantFrom(...base64String);
};

// provides a random URL schema supported by the whatwg-url library
exports.fcSchemas = function(withFtp = true) {
    return fc.constantFrom(...(withFtp ? schemas : schemas.slice(1)));
};

// provides a random supported language string
exports.fcSupportedLanguages = function() {
    return fc.constantFrom(...supportedLanguages);
};

// provides a random mime type
exports.fcMimeTypes = function() {
    return fc.constantFrom(...mimeTypes);
};

// provides a random PrivateBin document formatter
exports.fcFormats = function() {
    return fc.constantFrom(...formats);
};

// provides random URLs
exports.fcUrl = function(withFragment = true, withQuery = true) {
    let url = {
        schema: exports.fcSchemas(),
        address: fc.array(exports.fcA2zString(), {minLength: 1}),
    };
    if (withFragment) {
        url.fragment = fc.string();
    }
    if(withQuery) {
        url.query = fc.array(exports.fcQueryString());
    }
    return fc.record(url);
};

exports.urlToString = function (url) {
    return url.schema + '://' + url.address.join('') + '/' + (url.query ? '?' +
        encodeURI(url.query.join('').replace(/^&+|&+$/gm,'')) : '') +
        (url.fragment ? '#' + encodeURI(url.fragment) : '');
};

exports.enableClipboard = function () {
    // @ts-ignore
    navigator.clipboard = (function () {
        let savedText = "";

        async function writeText(text) {
            savedText = text;
        };

        async function readText() {
            return savedText;
        };

        return {
            writeText,
            readText,
        };
    })();
};
