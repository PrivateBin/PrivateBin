'use strict';
const common = require('../common');

describe('PasteDecrypter', function () {
    this.timeout(30000);

    function setupCrypto() {
        Object.defineProperty(window, 'crypto', {
            value: new WebCrypto(),
            configurable: true,
            enumerable: true,
            writable: false
        });
        // ensure zlib is getting loaded
        PrivateBin.Controller.initZlib();
        global.atob = common.atob;
        global.btoa = common.btoa;
    }

    async function waitFor(condition) {
        const deadline = Date.now() + 5000;
        while (Date.now() < deadline) {
            if (condition()) {
                return;
            }
            await new Promise(resolve => setTimeout(resolve, 50));
        }
        throw new Error('condition not met within 5 seconds');
    }

    it('renders valid comments when another comment cannot be decrypted', async function () {
        const pasteId = '5b65a01b43987bc2';
        // Generate the key before setting the URL, which carries it as a
        // base58 encoded fragment.
        globalThis.cleanup();
        setupCrypto();
        const key = PrivateBin.CryptTool.getSymmetricKey(),
            hash = PrivateBin.CryptTool.base58encode(key);
        const clean = globalThis.cleanup('', {
            url: 'https://example.com/?' + pasteId + '#' + hash
        });
        setupCrypto();
        document.body.innerHTML = (
            '<div id="errormessage" class="hidden"></div>' +
            '<div id="loadingindicator" class="hidden"></div>' +
            '<div id="status" class="hidden"></div>' +
            '<div id="remainingtime" class="hidden"></div>' +
            '<div id="placeholder" class="hidden"></div>' +
            '<div id="prettymessage" class="hidden"><pre id="prettyprint" class="prettyprint linenums:1"></pre></div>' +
            '<div id="plaintext" class="hidden"></div>' +
            '<div id="attachment" class="hidden"></div>' +
            '<div id="attachmentPreview" class="hidden"></div>' +
            '<div id="discussion" class="hidden"><div id="commentcontainer"></div></div>' +
            '<div id="templates">' +
            '    <article id="commenttemplate" class="comment">' +
            '        <div class="commentmeta">' +
            '            <span class="nickname">name</span>' +
            '            <span class="commentdate">0000-00-00</span>' +
            '        </div>' +
            '        <div class="commentdata">c</div>' +
            '        <button class="btn btn-default btn-sm">Reply</button>' +
            '    </article>' +
            '    <p id="commenttailtemplate" class="comment">' +
            '        <button class="btn btn-default btn-sm">Add comment</button>' +
            '    </p>' +
            '    <div id="replytemplate" class="reply hidden">' +
            '        <input type="text" id="nickname" />' +
            '        <textarea id="replymessage" class="replymessage"></textarea>' +
            '        <div id="replystatus" class="statusmessage hidden"></div>' +
            '        <button id="replybutton" class="btn btn-default btn-sm">Post comment</button>' +
            '    </div>' +
            '</div>' +
            '<button id="newbutton" class="hidden"></button>' +
            '<button id="clonebutton" class="hidden"></button>' +
            '<button id="rawtextbutton" class="hidden"></button>' +
            '<button id="downloadtextbutton" class="hidden"></button>' +
            '<button id="retrybutton" class="hidden"></button>' +
            '<button id="qrcodelink" class="hidden"></button>' +
            '<a id="emaillink"></a>' +
            '<div id="copyShortcutHint" class="hidden"></div>' +
            '<button id="shortenbutton"></button>'
        );
        PrivateBin.Alert.init();
        PrivateBin.Model.init();
        PrivateBin.PasteStatus.init();
        PrivateBin.PasteViewer.init();
        PrivateBin.AttachmentViewer.init();
        PrivateBin.DiscussionViewer.init();
        PrivateBin.TopNav.init();
        PrivateBin.CopyToClipboard.init();

        const pasteCipher = await PrivateBin.CryptTool.cipher(
                key, '', JSON.stringify({paste: 'hello'}), [null, 'plaintext', 1, 0]
            ),
            goodCipher = await PrivateBin.CryptTool.cipher(
                key, '', JSON.stringify({comment: 'good comment', nickname: 'Alice'}),
                [pasteId, pasteId]
            ),
            // A comment encrypted with a different key cannot be decrypted
            // with the document key, as an attacker forging a comment
            // without knowing the key would produce.
            forgedCipher = await PrivateBin.CryptTool.cipher(
                'attacker-key', '', JSON.stringify({comment: 'forged'}),
                [pasteId, pasteId]
            );
        const paste = {
            ct: pasteCipher[0],
            adata: pasteCipher[1],
            meta: {time_to_live: 0},
            comments: [
                {
                    ct: forgedCipher[0],
                    adata: forgedCipher[1],
                    id: '1111111111111111',
                    parentid: pasteId,
                    meta: {created: 1}
                },
                {
                    ct: goodCipher[0],
                    adata: goodCipher[1],
                    id: '2222222222222222',
                    parentid: pasteId,
                    meta: {created: 2}
                }
            ],
            getCipherData: function () {
                return [this.ct, this.adata];
            },
            getFormat: function () {
                return this.adata[1];
            },
            isBurnAfterReadingEnabled: function () {
                return this.adata[3];
            },
            isDiscussionEnabled: function () {
                return this.adata[2];
            },
            getTimeToLive: function () {
                return this.meta.time_to_live || 0;
            }
        };
        PrivateBin.PasteDecrypter.run(paste);
        await waitFor(function () {
            return !document.getElementById('discussion').classList.contains('hidden');
        });
        assert.strictEqual(
            document.getElementById('commentcontainer').querySelectorAll('article.comment').length,
            1,
            'only the decryptable comment is rendered'
        );
        assert.ok(
            document.getElementById('commentcontainer').textContent.includes('good comment'),
            'the decryptable comment is shown'
        );
        assert.ok(
            document.getElementById('loadingindicator').classList.contains('hidden'),
            'the loading indicator is hidden'
        );
        assert.ok(
            document.getElementById('errormessage').classList.contains('hidden'),
            'no error is shown for the undecryptable comment'
        );
        clean();
    });
});
