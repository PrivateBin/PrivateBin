/**
 * PrivateBin "mono" and "mono-sidebar" templates
 *
 * The format is chosen with a row of radio buttons. js/privatebin.js reads and
 * sets the hidden select #pasteFormatter, so this script keeps both in step.
 * Comments get the first letter of the nickname as avatar (data-initial).
 * Everything else of the templates is HTML and CSS.
 *
 * External file, because the default content security policy forbids inline
 * scripts.
 */
(function () {
    'use strict';

    // comment avatars: the first letter of the nickname, shown by the CSS
    const comments = document.getElementById('commentcontainer');
    if (comments && typeof MutationObserver !== 'undefined') {
        new MutationObserver(function () {
            comments.querySelectorAll('.nickname:not([data-initial])').forEach(function (nickname) {
                nickname.dataset.initial = (nickname.textContent.trim().charAt(0) || '?').toUpperCase();
            });
        }).observe(comments, { childList: true, subtree: true });
    }

    const select = document.getElementById('pasteFormatter');
    const radios = document.querySelectorAll('input[name="pasteFormatterChoice"]');
    if (!select || radios.length === 0) {
        return;
    }

    // radio button chosen: hand the format to PrivateBin through its select
    radios.forEach(function (radio) {
        radio.addEventListener('change', function () {
            if (radio.checked) {
                select.value = radio.value;
                select.dispatchEvent(new Event('change'));
            }
        });
    });

    // PrivateBin sets the select without an event when a document is cloned
    // or a new one is started, the radio buttons follow once it is done
    function followSelect() {
        radios.forEach(function (radio) {
            radio.checked = radio.value === select.value;
        });
    }
    ['clonebutton', 'newbutton'].forEach(function (id) {
        const button = document.getElementById(id);
        if (button) {
            button.addEventListener('click', function () {
                setTimeout(followSelect, 0);
            });
        }
    });
}());
