'use strict';
const common = require('../common');
const fc = require('fast-check');

const bodyTemplate = `<div id="status" class="hidden"></div>
<div id="errormessage" class="hidden"></div>
<div id="discussion">
	<h4>Discussion</h4>
	<div id="commentcontainer"></div>
</div>
<div id="templates">
	<template id="commenttemplate">
		<article class="comment">
			<div class="commentmeta">
				<span class="nickname">name</span>
				<span class="commentdate">0000-00-00</span>
			</div>
			<div class="commentdata">c</div>
			<button class="btn btn-default btn-sm">Reply</button>
		</article>
	</template>
	<template id="commenttailtemplate">
		<p class="comment">
			<button class="btn btn-default btn-sm">Add comment</button>
		</p>
	</template>
	<template id="replytemplate">
		<div class="reply hidden">
			<input type="text" id="nickname" class="form-control" title="Optional nickname…"
				placeholder="Optional nickname…" />
			<textarea id="replymessage" class="replymessage form-control" cols="80" rows="7"></textarea>
			<br />
			<div id="replystatus" role="alert" class="statusmessage hidden alert">
				<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#info-circle"></use></svg>
			</div>
			<button id="replybutton" class="btn btn-default btn-sm">Post comment</button>
		</div>
	</template>
</div>
`;

describe('DiscussionViewer', function () {
    describe('handleNotification, prepareNewDiscussion, addComment, finishDiscussion, getReplyMessage, getReplyNickname, getReplyCommentId & highlightComment', function () {
        this.timeout(30000);

        it('displays & hides comments as requested', () => {
            fc.assert(fc.property(
                fc.array(
                    fc.record({
                        idArray: fc.array(common.fcAlnumString(), {minLength: 1}),
                        parentidArray: fc.array(common.fcAlnumString(), {minLength: 1}),
                        data: fc.string(),
                        meta: fc.record({
                            nickname: fc.string(),
                            postdate: fc.nat(),
                            vizhash: fc.string()
                        })
                    })
                ),
                fc.nat(),
                fc.boolean(),
                fc.string(),
                fc.string(),
                fc.constantFrom('loading', 'danger', 'other'),
                fc.string({minLength: 1}),
                function (comments, commentKey, fadeOut, nickname, message, alertType, alert) {
                    var clean = globalThis.cleanup(),
                        results = [];
                    PrivateBin.Model.reset();
                    PrivateBin.Helper.reset();
                    document.body.innerHTML = bodyTemplate;
                    PrivateBin.Model.init();
                    PrivateBin.Alert.init();
                    PrivateBin.DiscussionViewer.init();
                    results.push(
                        !document.getElementById('discussion').classList.contains('hidden')
                    );
                    PrivateBin.DiscussionViewer.prepareNewDiscussion();
                    results.push(
                        document.getElementById('discussion').classList.contains('hidden')
                    );
                    comments.forEach(function (comment) {
                        comment.id = comment.idArray.join('');
                        comment.parentid = comment.parentidArray.join('');
                        comment.getCreated = function() { return comment.meta.postdate; };
                        comment.getIcon = function() { return comment.meta.vizhash; };
                        PrivateBin.DiscussionViewer.addComment(comment, comment.data, comment.meta.nickname);
                    });
                    results.push(
                        document.getElementById('discussion').classList.contains('hidden')
                    );
                    PrivateBin.DiscussionViewer.finishDiscussion();
                    results.push(
                        !document.getElementById('discussion').classList.contains('hidden') &&
                        comments.length + 1 >= document.getElementById('commentcontainer').children.length
                    );
                    if (comments.length > 0) {
                        if (commentKey >= comments.length) {
                            commentKey = commentKey % comments.length;
                        }
                        // commentKey is reduced modulo comments.length above.
                        // eslint-disable-next-line security/detect-object-injection
                        PrivateBin.DiscussionViewer.highlightComment(comments[commentKey].id, fadeOut);
                        results.push(
                            // commentKey is reduced modulo comments.length above.
                            // eslint-disable-next-line security/detect-object-injection
                            document.getElementById('comment_' + comments[commentKey].id).classList.contains('highlight')
                        );
                    }
                    // clicking "Add comment" button should open the reply form
                    document.getElementById('commentcontainer').querySelector('button').click();
                    results.push(
                        document.getElementById('reply') !== null &&
                        !document.getElementById('reply').classList.contains('hidden')
                    );
                    document.querySelector('#reply #nickname').value = nickname;
                    document.querySelector('#reply #replymessage').value = message;
                    PrivateBin.DiscussionViewer.getReplyCommentId();
                    results.push(
                        PrivateBin.DiscussionViewer.getReplyNickname() === document.querySelector('#reply #nickname').value &&
                        PrivateBin.DiscussionViewer.getReplyMessage() === document.querySelector('#reply #replymessage').value
                    );
                    var notificationResult = PrivateBin.DiscussionViewer.handleNotification(alertType === 'other' ? alert : alertType);
                    if (alertType === 'loading') {
                        results.push(notificationResult === false);
                    } else {
                        results.push(
                            alertType === 'danger' ? (
                                notificationResult.classList.contains('alert-danger') &&
                                !notificationResult.classList.contains('alert-info')
                            ) : (
                                !notificationResult.classList.contains('alert-danger') &&
                                notificationResult.classList.contains('alert-info')
                            )
                        );
                        results.push(
                            notificationResult.querySelector('use').getAttribute('href') ===
                            'img/bootstrap-icons.svg#' + (alertType === 'danger' ? 'exclamation-triangle' : 'info-circle')
                        );
                    }
                    clean();
                    return results.every(element => element);
                }
            ));
        });

        it('opens reply forms below comments & posts comments exactly once', () => {
            const clean = globalThis.cleanup();
            PrivateBin.Model.reset();
            PrivateBin.Helper.reset();
            document.body.innerHTML = bodyTemplate;
            PrivateBin.Model.init();
            PrivateBin.Alert.init();
            PrivateBin.DiscussionViewer.init();

            // count invocations of the comment posting handler
            let sendCommentCalls = 0;
            const sendComment = PrivateBin.PasteEncrypter.sendComment;
            PrivateBin.PasteEncrypter.sendComment = function () {
                ++sendCommentCalls;
            };

            const comment = {
                id: 'faq1',
                parentid: '',
                getCreated: () => 0,
                getIcon: () => ''
            };

            PrivateBin.DiscussionViewer.prepareNewDiscussion();
            PrivateBin.DiscussionViewer.addComment(comment, 'comment text', 'nickname');
            PrivateBin.DiscussionViewer.finishDiscussion();

            const commentElement = document.getElementById('comment_faq1');
            assert.ok(commentElement !== null, 'comment got rendered');

            // clicking "Reply" on the comment opens the reply form below it
            commentElement.querySelector('button').click();
            const replyForm = document.getElementById('reply');
            assert.ok(replyForm !== null, 'reply form got instantiated');
            assert.ok(!replyForm.classList.contains('hidden'), 'reply form is visible');
            assert.ok(commentElement.contains(replyForm), 'reply form opened below the comment');
            assert.strictEqual(PrivateBin.DiscussionViewer.getReplyCommentId(), 'faq1');
            replyForm.querySelector('#replybutton').click();
            assert.strictEqual(sendCommentCalls, 1, 'posting invokes the handler exactly once');

            // clicking "Add comment" opens the reply form on the top level
            document.getElementById('commenttail').querySelector('button').click();
            assert.ok(!replyForm.classList.contains('hidden'), 'reply form is visible again');
            assert.ok(!commentElement.contains(replyForm), 'reply form moved out of the comment');
            assert.strictEqual(PrivateBin.DiscussionViewer.getReplyCommentId(), undefined);
            replyForm.querySelector('#replybutton').click();
            assert.strictEqual(sendCommentCalls, 2, 'posting invokes the handler exactly once');

            // reinitializing the discussion rebinds the handler exactly once
            PrivateBin.DiscussionViewer.prepareNewDiscussion();
            PrivateBin.DiscussionViewer.addComment(comment, 'comment text', 'nickname');
            PrivateBin.DiscussionViewer.finishDiscussion();
            const newCommentElement = document.getElementById('comment_faq1');
            newCommentElement.querySelector('button').click();
            const newReplyForm = document.getElementById('reply');
            assert.notStrictEqual(newReplyForm, replyForm, 'reinitialization creates a fresh reply form');
            assert.ok(newCommentElement.contains(newReplyForm), 'reply form opened below the new comment');
            newReplyForm.querySelector('#replybutton').click();
            assert.strictEqual(sendCommentCalls, 3, 'after reinitialization the handler is bound exactly once');

            PrivateBin.PasteEncrypter.sendComment = sendComment;
            clean();
        });
    });
});
