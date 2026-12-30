'use strict';

// testing prerequisites
const originalHostGlobals = Object.getOwnPropertyDescriptors(global);
const originalConsole = Object.getOwnPropertyDescriptors(global.console);
global.assert = require('assert');
const fc = require('fast-check');
const { JSDOM } = require('jsdom');
const domKeys = require('jsdom-global/keys').concat('CSS');
const defaultDomHtml = '<head><meta charset="utf-8"></head><body></body>';

// Single JSDOM instance reused across tests: jsdom 31 retains ~1 MB per new
// JSDOM() even after window.close(), so recreating it on every cleanup()
// exhausts Node's default 4 GB heap across property-test runs. Instead, we
// reconfigure the URL, reset the document, remove window/document listeners
// and restore changed properties in place.
const dom = new JSDOM(`<!doctype html><html>${defaultDomHtml}</html>`);
const domWindow = dom.window;

let trackedListeners = [];
for (const target of [domWindow, domWindow.document]) {
    const addEventListener = target.addEventListener.bind(target);
    target.addEventListener = function (type, listener, options) {
        trackedListeners.push([target, type, listener, options]);
        return addEventListener(type, listener, options);
    };
}

function removeListeners() {
    for (const [target, type, listener, optionsOrCapture] of trackedListeners) {
        target.removeEventListener(type, listener, optionsOrCapture);
    }
    trackedListeners = [];
}

function sameDescriptor(a, b) {
    return Boolean(a && b) &&
        Object.is(a.value, b.value) && a.get === b.get && a.set === b.set &&
        a.writable === b.writable && a.enumerable === b.enumerable &&
        a.configurable === b.configurable;
}

function restoreProperty(target, key, descriptor) {
    const current = Object.getOwnPropertyDescriptor(target, key);
    if (sameDescriptor(current, descriptor)) return;
    if (descriptor) {
        Object.defineProperty(target, key, descriptor);
    } else if (current) {
        Reflect.deleteProperty(target, key);
    }
}

function snapshotProperties(target) {
    const descriptors = Object.getOwnPropertyDescriptors(target);
    for (const key of Object.keys(descriptors)) {
        // Preserve jsdom's internal state and non-configurable browser properties.
        // eslint-disable-next-line security/detect-object-injection
        if (key.startsWith('_') || !descriptors[key].configurable) {
            // eslint-disable-next-line security/detect-object-injection
            delete descriptors[key];
        }
    }
    return {target, descriptors: new Map(Object.entries(descriptors))};
}

function restoreSnapshot(snapshot) {
    const current = Object.getOwnPropertyDescriptors(snapshot.target);
    for (const [key, initial] of snapshot.descriptors) {
        // eslint-disable-next-line security/detect-object-injection
        if (!sameDescriptor(initial, current[key])) {
            Object.defineProperty(snapshot.target, key, initial);
        }
    }
    for (const key of Object.keys(current)) {
        // eslint-disable-next-line security/detect-object-injection
        if (!key.startsWith('_') && !snapshot.descriptors.has(key) && current[key].configurable) {
            Reflect.deleteProperty(snapshot.target, key);
        }
    }
}

// Cancel callbacks left over from a previous DOM state, including Bootstrap
// transitions scheduled with Node's global timers.
const nodeTimers = require('node:timers');
const util = require('node:util');
const pendingTimers = new Set();
const pendingWindowTimers = new Set();

function trackGlobalTimer(original, repeat) {
    const tracked = function (...args) {
        const [callback, delay, ...params] = args;
        if (typeof callback !== 'function') {
            return original.apply(this, args);
        }
        const timer = original.call(this, function (...values) {
            if (!pendingTimers.has(timer)) return;
            if (!repeat) pendingTimers.delete(timer);
            return callback.apply(this, values);
        }, delay, ...params);
        pendingTimers.add(timer);
        return timer;
    };
    if (original[util.promisify.custom]) {
        Object.defineProperty(tracked, util.promisify.custom, {
            value: original[util.promisify.custom], configurable: true
        });
    }
    return tracked;
}
global.setTimeout = trackGlobalTimer(nodeTimers.setTimeout, false);
global.setInterval = trackGlobalTimer(nodeTimers.setInterval, true);
global.clearTimeout = function (timer) {
    pendingTimers.delete(timer);
    return nodeTimers.clearTimeout(timer);
};
global.clearInterval = function (timer) {
    pendingTimers.delete(timer);
    return nodeTimers.clearInterval(timer);
};

for (const [name, repeat] of [['setTimeout', false], ['setInterval', true]]) {
    // Names are the fixed timer functions listed above.
    // eslint-disable-next-line security/detect-object-injection
    const original = domWindow[name];
    // eslint-disable-next-line security/detect-object-injection
    domWindow[name] = function (callback, ...args) {
        if (typeof callback !== 'function') {
            return original.call(this, callback, ...args);
        }
        const timer = original.call(this, function (...values) {
            if (!repeat) pendingWindowTimers.delete(timer);
            return callback.apply(this, values);
        }, ...args);
        pendingWindowTimers.add(timer);
        return timer;
    };
}

function cancelPendingTimers() {
    for (const timer of pendingTimers) nodeTimers.clearTimeout(timer);
    pendingTimers.clear();
    for (const timer of pendingWindowTimers) domWindow.clearTimeout(timer);
    pendingWindowTimers.clear();
}

const browserSnapshots = [
    domWindow,
    domWindow.document,
    domWindow.navigator,
    domWindow.URL
].map(snapshotProperties);

const eventHandlerKeys = Object.getOwnPropertyNames(domWindow)
    .filter(key => /^on[a-z]+$/.test(key));
const originalFetch = Object.getOwnPropertyDescriptor(global, 'fetch');

let stubRecords = [];

function restoreStub(record) {
    if (!record.active) return;
    record.active = false;
    restoreProperty(record.target, record.property, record.descriptor);
}

function restoreStubs() {
    for (const record of stubRecords.reverse()) {
        restoreStub(record);
    }
    stubRecords = [];
}

// Replaces a property until the returned function or cleanup() restores it.
exports.stub = function (target, property, value) {
    let record = stubRecords.find(entry =>
        entry.active && entry.target === target && entry.property === property
    );
    if (!record) {
        record = {
            target,
            property,
            descriptor: Object.getOwnPropertyDescriptor(target, property),
            active: true
        };
        stubRecords.push(record);
    }
    Object.defineProperty(target, property, {
        value,
        configurable: true,
        writable: true,
        enumerable: record.descriptor ? record.descriptor.enumerable : true
    });
    return function () {
        restoreStub(record);
    };
};

// Installs the crypto implementation and binary-safe base64 helpers used by encryption tests.
exports.enableCrypto = function () {
    exports.stub(domWindow, 'crypto', new global.WebCrypto());
    exports.stub(global, 'atob', exports.atob);
    exports.stub(global, 'btoa', exports.btoa);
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
    cancelPendingTimers();
    restoreStubs();
    removeListeners();

    dom.cookieJar.removeAllCookiesSync();
    dom.reconfigure({ url: (options && options.url) || 'about:blank' });
    for (const snapshot of browserSnapshots) {
        restoreSnapshot(snapshot);
    }
    for (const key of eventHandlerKeys) {
        // Keys come from the browser window created by jsdom.
        // eslint-disable-next-line security/detect-object-injection
        if (domWindow[key] !== null) domWindow[key] = null;
        // eslint-disable-next-line security/detect-object-injection
        if (domWindow.document[key]) domWindow.document[key] = null;
    }
    restoreProperty(global, 'fetch', originalFetch);
    for (const [key, descriptor] of Object.entries(originalConsole)) {
        if (descriptor.configurable) {
            restoreProperty(global.console, key, descriptor);
        }
    }

    if (options && typeof options.userAgent === 'string') {
        Object.defineProperty(domWindow.navigator, 'userAgent', {
            value: options.userAgent,
            configurable: true
        });
    }

    const root = domWindow.document.documentElement;
    for (const attribute of Array.from(root.attributes)) {
        root.removeAttribute(attribute.name);
    }
    root.innerHTML = html || defaultDomHtml;
    syncDomGlobals();
    loadBootstrap();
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

// Remember only the globals installed by the test environment for final teardown.
const installedGlobals = new Set([...domKeys, 'document', 'window']);
for (const [key, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(global))) {
    const original = Object.getOwnPropertyDescriptor(originalHostGlobals, key);
    if (!sameDescriptor(original ? original.value : undefined, descriptor)) {
        installedGlobals.add(key);
    }
}
installedGlobals.add('fetch');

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
    exports.stub(navigator, 'clipboard', (function () {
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
    })());
};

let domClosed = false;
// Close the browser environment and restore Node's original globals.
exports.teardownDom = function () {
    if (domClosed) return;
    domClosed = true;
    cancelPendingTimers();
    restoreStubs();
    removeListeners();
    domWindow.close();

    const original = new Map(Object.entries(originalHostGlobals));
    for (const key of installedGlobals) {
        restoreProperty(global, key, original.get(key));
    }
    for (const [key, descriptor] of Object.entries(originalConsole)) {
        if (descriptor.configurable) {
            restoreProperty(global.console, key, descriptor);
        }
    }
};

exports.mochaHooks = {
    afterEach() {
        if (!domClosed) global.cleanup();
    },
    afterAll() {
        exports.teardownDom();
    }
};
