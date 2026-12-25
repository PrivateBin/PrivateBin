'use strict';
const common = require('../common');

describe('PasteDecrypter', function () {
    describe('PBKDF2 iteration warning', function () {
        afterEach(function () {
            cleanup();
        });

        it('asks for confirmation before decrypting a document with a very high iteration count', function () {
            globalThis.cleanup('', {url: 'ftp://example.com/?0000000000000000'});
            document.body.innerHTML =
                '<div id="errormessage" class="hidden"></div>' +
                '<div id="loadingindicator" class="hidden"></div>' +
                '<div id="status" class="hidden"></div>' +
                '<div id="pbkdf2warnmodal" tabindex="-1" class="modal" role="dialog" aria-hidden="true">' +
                '<div class="modal-dialog" role="document"><div class="modal-content">' +
                '<div class="modal-header"><h5 class="modal-title"></h5>' +
                '<button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>' +
                '<div class="modal-body text-center">' +
                '<button id="pbkdf2warn-open" type="button" data-bs-dismiss="modal">' +
                'Yes, open it</button></div></div></div></div>';
            PrivateBin.Alert.init();

            // a document whose cipher spec uses an attacker-controlled, very
            // high iteration count, far above the warning threshold
            const oversizedIterations = PrivateBin.CryptTool.PBKDF2_ITERATIONS * 100,
                paste = {
                adata: [
                    ['DLAezyPai/y3Gzo8LmUe5A==', 'G550BaMPE+k=', oversizedIterations, 256, 128, 'aes', 'gcm', 'zlib'],
                    'plaintext', false, false
                ]
            };
            PrivateBin.PasteDecrypter.run(paste);

            const modal = document.getElementById('pbkdf2warnmodal');
            assert.ok(modal.classList.contains('show'), 'warning dialog is shown');
            assert.ok(
                modal.querySelector('.modal-title').textContent.indexOf(oversizedIterations.toString()) !== -1,
                'warning dialog mentions the iteration count'
            );
        });

        it('does not ask for confirmation below the threshold', function () {
            globalThis.cleanup('', {url: 'ftp://example.com/?0000000000000000'});
            document.body.innerHTML =
                '<div id="errormessage" class="hidden"></div>' +
                '<div id="loadingindicator" class="hidden"></div>' +
                '<div id="status" class="hidden"></div>' +
                '<div id="pbkdf2warnmodal" tabindex="-1" class="modal" role="dialog" aria-hidden="true">' +
                '<div class="modal-dialog" role="document"><div class="modal-content">' +
                '<div class="modal-header"><h5 class="modal-title"></h5>' +
                '<button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>' +
                '<div class="modal-body text-center">' +
                '<button id="pbkdf2warn-open" type="button" data-bs-dismiss="modal">' +
                'Yes, open it</button></div></div></div></div>';
            PrivateBin.Alert.init();

            // the iteration count is right at the threshold (10x the default),
            // which must not trigger the warning
            const paste = {
                adata: [
                    ['DLAezyPai/y3Gzo8LmUe5A==', 'G550BaMPE+k=', PrivateBin.CryptTool.PBKDF2_ITERATIONS * 10, 256, 128, 'aes', 'gcm', 'zlib'],
                    'plaintext', false, false
                ]
            };

            // run() proceeds past the warning into decryption; stub the parts
            // it reaches so the test only observes that no warning is shown
            let proceeded = false;
            const originalGetPasteKey = PrivateBin.Model.getPasteKey;
            PrivateBin.Model.getPasteKey = function () {
                proceeded = true;
                throw 'stop here, the warning was not shown';
            };
            try {
                PrivateBin.PasteDecrypter.run(paste);
            } catch (err) {
                // expected, the stub throws to halt decryption
            } finally {
                PrivateBin.Model.getPasteKey = originalGetPasteKey;
            }

            const modal = document.getElementById('pbkdf2warnmodal');
            assert.ok(proceeded, 'decryption was attempted, i.e. no warning was shown');
            assert.ok(!modal.classList.contains('show'), 'warning dialog is not shown');
        });
    });
});