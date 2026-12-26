'use strict';

describe('PasteDecrypter', function () {
    describe('PBKDF2 iteration warning', function () {
        const modalHtml =
            '<div id="pbkdf2warnmodal" tabindex="-1" class="modal" role="dialog" aria-hidden="true">' +
            '<div class="modal-dialog" role="document"><div class="modal-content">' +
            '<div class="modal-header"><h5 class="modal-title"></h5>' +
            '<button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>' +
            '<div class="modal-body text-center">' +
            '<button id="pbkdf2warn-open" type="button" data-bs-dismiss="modal">' +
            'Yes, open it</button></div></div></div></div>';

        afterEach(function () {
            cleanup();
        });

        function setup(withModal) {
            globalThis.cleanup('', {url: 'ftp://example.com/?0000000000000000'});
            document.body.innerHTML =
                '<div id="errormessage" class="hidden"></div>' +
                '<div id="loadingindicator" class="hidden"></div>' +
                '<div id="status" class="hidden"></div>' +
                (withModal ? modalHtml : '');
            PrivateBin.Alert.init();
        }

        function pasteWithIterations(iterations) {
            return {
                adata: [
                    ['DLAezyPai/y3Gzo8LmUe5A==', 'G550BaMPE+k=', iterations, 256, 128, 'aes', 'gcm', 'zlib'],
                    'plaintext', false, false
                ]
            };
        }

        // run() proceeds past the warning into decryption; stub the first
        // step it reaches so the tests only observe whether the warning
        // let it through, and halt decryption by throwing
        function stubGetPasteKey() {
            const originalGetPasteKey = PrivateBin.Model.getPasteKey;
            let proceeded = false;
            PrivateBin.Model.getPasteKey = function () {
                proceeded = true;
                throw new Error('stop here, the warning was answered');
            };
            return {
                get proceeded() {
                    return proceeded;
                },
                restore() {
                    PrivateBin.Model.getPasteKey = originalGetPasteKey;
                }
            };
        }

        it('asks for confirmation and decrypts after the user confirms', async function () {
            setup(true);
            const oversizedIterations = PrivateBin.CryptTool.PBKDF2_ITERATIONS * 100,
                stub = stubGetPasteKey();
            try {
                const runPromise = PrivateBin.PasteDecrypter.run(pasteWithIterations(oversizedIterations));
                const modal = document.getElementById('pbkdf2warnmodal');
                assert.ok(modal.classList.contains('show'), 'warning dialog is shown');
                assert.ok(
                    modal.querySelector('.modal-title').textContent.indexOf(oversizedIterations.toString()) !== -1,
                    'warning dialog mentions the iteration count'
                );
                assert.ok(!stub.proceeded, 'decryption does not start before the user confirms');
                modal.querySelector('#pbkdf2warn-open').click();
                // the stub throws once run() proceeds past the warning,
                // which rejects the promise returned by run()
                await assert.rejects(runPromise, /stop here/);
                assert.ok(stub.proceeded, 'decryption was attempted after confirmation');
            } finally {
                stub.restore();
            }
        });

        it('does not decrypt when the warning is dismissed', async function () {
            setup(true);
            const stub = stubGetPasteKey();
            try {
                const runPromise = PrivateBin.PasteDecrypter.run(
                    pasteWithIterations(PrivateBin.CryptTool.PBKDF2_ITERATIONS * 100)
                );
                const modal = document.getElementById('pbkdf2warnmodal');
                assert.ok(modal.classList.contains('show'), 'warning dialog is shown');
                // every dismissal (close button, Escape, backdrop) ends in
                // Bootstrap hiding the modal
                modal.dispatchEvent(new window.Event('hidden.bs.modal', {bubbles: true}));
                await runPromise;
                assert.ok(!stub.proceeded, 'decryption was not attempted after dismissal');
            } finally {
                stub.restore();
            }
        });

        it('does not ask for confirmation below the threshold', async function () {
            setup(true);
            // the iteration count is right at the threshold (10x the default),
            // which must not trigger the warning
            const stub = stubGetPasteKey();
            try {
                await assert.rejects(
                    PrivateBin.PasteDecrypter.run(pasteWithIterations(PrivateBin.CryptTool.PBKDF2_ITERATIONS * 10)),
                    /stop here/
                );
                assert.ok(stub.proceeded, 'decryption was attempted, i.e. no warning was shown');
                assert.ok(
                    !document.getElementById('pbkdf2warnmodal').classList.contains('show'),
                    'warning dialog is not shown'
                );
            } finally {
                stub.restore();
            }
        });

        it('proceeds without a warning when the template has no modal', async function () {
            setup(false);
            const stub = stubGetPasteKey();
            try {
                await assert.rejects(
                    PrivateBin.PasteDecrypter.run(pasteWithIterations(PrivateBin.CryptTool.PBKDF2_ITERATIONS * 100)),
                    /stop here/
                );
                assert.ok(stub.proceeded, 'decryption was attempted, i.e. no warning could be shown');
            } finally {
                stub.restore();
            }
        });
    });
});
