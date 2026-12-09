<?php declare(strict_types=1);
/**
 * PrivateBin "mono" template, based on tpl/bootstrap5.php
 *
 * The editor sits in a card, format and editor tabs in its head, the options
 * in its footer. tpl/mono-sidebar.php shows the same page with the options in
 * a side panel. Both share this file, css/mono/mono.css on top
 * of css/bootstrap5/privatebin.css, and js/mono.js.
 *
 * Enable it in cfg/conf.php:
 *   availabletemplates[] = "mono"
 *   template = "mono"
 * Options in [template_options]: contrast = "high", footer = "name"
 */
use PrivateBin\I18n;

// template options, unknown values fall back to the defaults
$OPTIONS = $TEMPLATEOPTIONS ?? [];
// set to "sidebar" by tpl/mono-sidebar.php
$LAYOUT = ($LAYOUT ?? '') === 'sidebar' ? 'sidebar' : 'card';
$CONTRAST = ($OPTIONS['contrast'] ?? '') === 'high' ? 'high' : 'normal';
$FOOTER = ($OPTIONS['footer'] ?? '') === 'name' ? 'name' : 'full';
// the server knows the first state of the page: the form to create a document
// or a document to load; it is rendered as such, so nothing moves on load
$PAGE = ['view' => 'create', 'read' => 'document'][$OPERATION ?? ''] ?? 'other';
$CREATEHIDDEN = $PAGE === 'create' ? '' : 'hidden';
$SIDEBAR = $LAYOUT === 'sidebar';
?><!DOCTYPE html>
<html lang="<?php echo I18n::getLanguage(); ?>"<?php echo I18n::isRtl() ? ' dir="rtl"' : ''; ?> class="h-100" data-layout="<?php echo $LAYOUT; ?>" data-contrast="<?php echo $CONTRAST; ?>" data-page="<?php echo $PAGE; ?>">
	<head>
		<meta charset="utf-8" />
		<meta http-equiv="Content-Security-Policy" content="<?php echo I18n::encode($CSPHEADER); ?>">
		<meta http-equiv="X-UA-Compatible" content="IE=edge">
		<meta name="viewport" content="width=device-width, initial-scale=1">
		<meta name="robots" content="noindex" />
		<meta name="google" content="notranslate">
		<title><?php echo I18n::_($NAME); ?></title>
		<link type="text/css" rel="stylesheet" href="css/bootstrap5/bootstrap<?php echo I18n::isRtl() ? '.rtl' : ''; ?>-5.3.8.css" />
		<link type="text/css" rel="stylesheet" href="css/bootstrap5/privatebin.css?<?php echo rawurlencode($VERSION); ?>" />
		<link type="text/css" rel="stylesheet" href="css/mono/mono.css?<?php echo rawurlencode($VERSION); ?>" />
<?php
if ($SYNTAXHIGHLIGHTING) :
?>
		<link type="text/css" rel="stylesheet" href="css/prettify/prettify.css?<?php echo rawurlencode($VERSION); ?>" />
<?php
    if (!empty($SYNTAXHIGHLIGHTINGTHEME)) :
?>
		<link type="text/css" rel="stylesheet" href="css/prettify/<?php echo rawurlencode($SYNTAXHIGHLIGHTINGTHEME); ?>.css?<?php echo rawurlencode($VERSION); ?>" />
<?php
    endif;
endif;
?>
		<noscript><link type="text/css" rel="stylesheet" href="css/noscript.css" /></noscript>
		<?php $this->_linkTag('js/zlib-1.4.0.js'); ?>
<?php
if ($QRCODE) :
?>
		<?php $this->_scriptTag('js/kjua-0.10.0.js', 'defer'); ?>
<?php
endif;
?>
		<?php $this->_scriptTag('js/zlib.js', 'defer'); ?>
		<?php $this->_scriptTag('js/base-x-5.0.1.js', 'defer'); ?>
		<?php $this->_scriptTag('js/bootstrap-5.3.8.js', 'defer'); ?>
		<?php $this->_scriptTag('js/dark-mode-switch.js', 'defer'); ?>
<?php
if ($SYNTAXHIGHLIGHTING) :
?>
		<?php $this->_scriptTag('js/prettify.js', 'defer'); ?>
<?php
endif;
if ($MARKDOWN) :
?>
		<?php $this->_scriptTag('js/showdown-2.1.0.js', 'defer'); ?>
<?php
endif;
?>
		<?php $this->_scriptTag('js/purify-3.4.17.js', 'defer'); ?>
		<?php $this->_scriptTag('js/legacy.js', 'defer'); ?>
		<?php $this->_scriptTag('js/privatebin.js', 'defer'); ?>
		<?php $this->_scriptTag('js/mono.js', 'defer'); ?>
<?php
if ($FILEUPLOAD) :
?>
		<?php $this->_scriptTag('js/splitview.js', 'defer'); ?>
<?php
endif;
?>
		<!-- icon -->
		<link rel="apple-touch-icon" href="<?php echo I18n::encode($BASEPATH); ?>img/apple-touch-icon.png" sizes="180x180" />
		<link rel="icon" type="image/png" href="img/favicon-32x32.png" sizes="32x32" />
		<link rel="icon" type="image/png" href="img/favicon-16x16.png" sizes="16x16" />
		<link rel="manifest" href="manifest.json?<?php echo rawurlencode($VERSION); ?>" />
		<link rel="mask-icon" href="img/safari-pinned-tab.svg" color="#ffcc00" />
		<link rel="shortcut icon" href="img/favicon.ico">
		<meta name="msapplication-config" content="browserconfig.xml">
		<meta name="theme-color" content="#ffe57e" />
		<!-- Twitter/social media cards -->
		<meta name="twitter:card" content="summary" />
		<meta name="twitter:title" content="<?php echo I18n::_('Encrypted note on %s', I18n::_($NAME)) ?>" />
		<meta name="twitter:description" content="<?php echo I18n::_('Visit this link to see the note. Giving the URL to anyone allows them to access the note, too.') ?>" />
		<meta name="twitter:image" content="<?php echo I18n::encode($BASEPATH); ?>img/apple-touch-icon.png" />
		<meta property="og:title" content="<?php echo I18n::_($NAME); ?>" />
		<meta property="og:site_name" content="<?php echo I18n::_($NAME); ?>" />
		<meta property="og:description" content="<?php echo I18n::_('Visit this link to see the note. Giving the URL to anyone allows them to access the note, too.') ?>" />
		<meta property="og:image" content="<?php echo I18n::encode($BASEPATH); ?>img/apple-touch-icon.png" />
		<meta property="og:image:type" content="image/png" />
		<meta property="og:image:width" content="180" />
		<meta property="og:image:height" content="180" />
	</head>
	<body role="document" data-compression="<?php echo rawurlencode($COMPRESSION); ?>" class="d-flex flex-column h-100">
		<div id="passwordmodal" tabindex="-1" class="modal fade" role="dialog" aria-hidden="true">
			<div class="modal-dialog modal-dialog-centered" role="document">
				<div class="modal-content">
					<div class="modal-body">
						<form id="passwordform" role="form">
							<div class="mb-3">
								<label for="passworddecrypt" class="form-label"><?php echo I18n::_('Please enter the password for this document:') ?></label>
								<div class="input-group">
									<input id="passworddecrypt" type="password" class="form-control input-password" placeholder="<?php echo I18n::_('Enter password') ?>" required="required" />
									<button class="btn btn-pb btn-icon toggle-password" type="button" title="<?php echo I18n::_('Show password'); ?>" aria-label="<?php echo I18n::_('Show password'); ?>">
										<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#eye" /></svg>
									</button>
								</div>
							</div>
							<button type="submit" class="btn btn-primary w-100"><svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#power" /></svg> <?php echo I18n::_('Decrypt') ?></button>
						</form>
					</div>
				</div>
			</div>
		</div>
<?php
if ($QRCODE) :
?>
		<div id="qrcodemodal" tabindex="-1" class="modal fade" role="dialog" aria-hidden="true">
			<div class="modal-dialog modal-dialog-centered" role="document">
				<div class="modal-content">
					<div class="modal-header">
						<h5 class="modal-title"><?php echo I18n::_('QR code') ?></h5>
						<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="<?php echo I18n::_('Close') ?>"></button>
					</div>
					<div class="modal-body">
						<div class="mx-auto" id="qrcode-display"></div>
					</div>
				</div>
			</div>
		</div>
<?php
endif;
if ($EMAIL) :
?>
		<div id="emailconfirmmodal" tabindex="-1" class="modal fade" role="dialog" aria-hidden="true">
			<div class="modal-dialog modal-dialog-centered" role="document">
				<div class="modal-content">
					<div class="modal-header">
						<h5 class="modal-title"><?php echo I18n::_('Recipient may become aware of your timezone, convert time to UTC?') ?></h5>
						<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="<?php echo I18n::_('Close') ?>"></button>
					</div>
					<div class="modal-body pb-dialog-actions">
						<div>
							<button id="emailconfirm-timezone-current" type="button" class="btn btn-pb"><svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#clock" /></svg> <?php echo I18n::_('Use Current Timezone') ?></button>
						</div>
						<div>
							<button id="emailconfirm-timezone-utc" type="button" class="btn btn-success"><svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#globe" /></svg> <?php echo I18n::_('Convert To UTC') ?></button>
						</div>
					</div>
				</div>
			</div>
		</div>
<?php
endif;
?>
		<nav id="topbar" class="d-flex flex-wrap align-items-center gap-2">
			<a class="reloadlink navbar-brand me-auto" href="">
				<img alt="" src="img/icon-mono.svg" height="32" />
				<span><?php echo I18n::_($NAME); ?></span>
			</a>
			<div id="loadingindicator" class="navbar-text<?php echo $PAGE === 'document' ? '' : ' hidden'; ?>">
				<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#clock" /></svg>
				<?php echo I18n::_('Loading…'), PHP_EOL; ?>
			</div>
			<div class="hidden">
				<button id="retrybutton" type="button" class="reloadlink hidden btn btn-primary">
					<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#repeat" /></svg> <?php echo I18n::_('Retry'), PHP_EOL; ?>
				</button>
			</div>
			<button id="newbutton" type="button" class="<?php echo $CREATEHIDDEN; ?> btn btn-pb">
				<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#file-earmark" /></svg> <?php echo I18n::_('New'), PHP_EOL; ?>
			</button>
<?php
if (!empty($LANGUAGESELECTION)) :
?>
			<div id="language" class="dropdown">
				<button type="button" class="btn btn-pb dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">
					<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#flag" /></svg> <span class="pb-btn-text"><?php echo $LANGUAGES[$LANGUAGESELECTION][0]; ?></span>
				</button>
				<ul class="dropdown-menu dropdown-menu-end" role="menu">
<?php
    foreach ($LANGUAGES as $key => $value) :
?>
					<li>
						<a href="#" class="dropdown-item<?php echo $key === $LANGUAGESELECTION ? ' active" aria-current="true' : ''; ?>" data-lang="<?php echo $key; ?>">
							<?php echo $value[0]; ?> (<?php echo $value[1]; ?>)
						</a>
					</li>
<?php
    endforeach;
?>
				</ul>
			</div>
<?php
endif;
if (!empty($TEMPLATESELECTION)) :
?>
			<div id="template" class="dropdown">
				<button type="button" class="btn btn-pb dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">
					<?php echo I18n::_('Theme'); ?>: <?php echo $TEMPLATESELECTION, PHP_EOL; ?>
				</button>
				<ul class="dropdown-menu dropdown-menu-end" role="menu">
<?php
    foreach ($TEMPLATES as $value) :
?>
					<li>
						<a href="#" class="dropdown-item<?php echo $value === $TEMPLATESELECTION ? ' active" aria-current="true' : ''; ?>" data-template="<?php echo $value; ?>">
							<?php echo $value; ?>
						</a>
					</li>
<?php
    endforeach;
?>
				</ul>
			</div>
<?php
endif;
?>
			<input id="bd-theme" type="checkbox" class="btn-check" autocomplete="off" />
			<label for="bd-theme" class="btn btn-pb btn-icon" title="<?php echo I18n::_('Dark Mode'); ?>">
				<svg class="pb-theme-light" width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#moon-stars" /></svg>
				<svg class="pb-theme-dark" width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#sun" /></svg>
				<span class="visually-hidden"><?php echo I18n::_('Dark Mode'); ?></span>
			</label>
		</nav>
<?php
// The options are the same in both layouts, only their place differs: card
// footer and card header (format) or side panel. Capture them once.
ob_start();
?>
					<div id="formatter" class="<?php echo $CREATEHIDDEN; ?>">
<?php
if ($SIDEBAR) :
?>
						<span class="form-label d-block"><?php echo I18n::_('Format'); ?></span>
<?php
endif;
?>
						<select id="pasteFormatter" name="pasteFormatter" class="visually-hidden" tabindex="-1" aria-hidden="true">
<?php
foreach ($FORMATTER as $key => $value) :
?>
							<option value="<?php echo I18n::encode($key); ?>"<?php
    if ($key === $FORMATTERDEFAULT) :
?> selected="selected"<?php
    endif;
?>><?php echo $value; ?></option>
<?php
endforeach;
?>
						</select>
						<div class="btn-group pb-segment" role="group" aria-label="<?php echo I18n::_('Format'); ?>">
<?php
foreach ($FORMATTER as $key => $value) :
?>
							<input type="radio" class="btn-check" name="pasteFormatterChoice" id="pasteFormatter-<?php echo I18n::encode($key); ?>" value="<?php echo I18n::encode($key); ?>" autocomplete="off"<?php
    if ($key === $FORMATTERDEFAULT) :
?> checked="checked"<?php
    endif;
?> />
							<label class="btn" for="pasteFormatter-<?php echo I18n::encode($key); ?>"><?php echo $value; ?></label>
<?php
endforeach;
?>
						</div>
					</div>
<?php
$FORMATTERBLOCK = ob_get_clean();
ob_start();
?>
					<div id="expiration" class="<?php echo $CREATEHIDDEN; ?><?php echo $SIDEBAR ? '' : ' input-group w-auto'; ?>">
<?php
if ($SIDEBAR) :
?>
						<label class="form-label" for="pasteExpiration"><?php echo I18n::_('Expires'); ?></label>
<?php
else :
?>
						<label class="input-group-text" for="pasteExpiration" title="<?php echo I18n::_('Expires'); ?>"><svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#clock" /></svg><span><?php echo I18n::_('Expires'); ?></span></label>
<?php
endif;
?>
						<select id="pasteExpiration" name="pasteExpiration" class="form-select">
<?php
foreach ($EXPIRE as $key => $value) :
?>
							<option value="<?php echo $key; ?>"<?php
    if ($key === $EXPIREDEFAULT) :
?> selected="selected"<?php
    endif;
?>><?php echo $value; ?></option>
<?php
endforeach;
?>
						</select>
					</div>
<?php
if ($SIDEBAR) :
?>
					<div class="d-grid gap-2">
						<span class="form-label"><?php echo I18n::_('Options'); ?></span>
<?php
endif;
?>
					<div id="burnafterreadingoption" class="<?php echo $CREATEHIDDEN; ?>">
						<input type="checkbox" class="btn-check" id="burnafterreading" name="burnafterreading" autocomplete="off"<?php
if ($BURNAFTERREADINGSELECTED) :
?> checked="checked"<?php
endif;
?> />
						<label class="btn btn-pb" for="burnafterreading"><svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#fire" /></svg> <?php echo I18n::_('Burn after reading'); ?></label>
					</div>
<?php
if ($DISCUSSION) :
?>
					<div id="opendiscussionoption" class="<?php echo $CREATEHIDDEN; ?>">
						<input type="checkbox" class="btn-check" id="opendiscussion" name="opendiscussion" autocomplete="off"<?php
    if ($OPENDISCUSSION) :
?> checked="checked"<?php
    endif;
?> />
						<label class="btn btn-pb" for="opendiscussion"><svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#chat-left-text" /></svg> <?php echo I18n::_('Open discussion'); ?></label>
					</div>
<?php
endif;
?>
					<div class="pb-tab-option <?php echo $CREATEHIDDEN; ?>">
						<input id="messagetab" type="checkbox" class="btn-check" checked="checked" autocomplete="off" />
						<label class="btn btn-pb" for="messagetab"><svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#indent" /></svg> <?php echo I18n::_('Tab key as character'); ?></label>
					</div>
<?php
if ($SIDEBAR) :
?>
					</div>
<?php
endif;
if ($FILEUPLOAD) :
?>
					<button type="button" class="btn btn-pb pb-attach-toggle" data-bs-toggle="collapse" data-bs-target="#pb-attach-panel" aria-expanded="false" aria-controls="pb-attach-panel"><svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#paperclip" /></svg> <?php echo I18n::_('Attach a file'); ?></button>
<?php
endif;
if ($PASSWORD) :
?>
					<div id="password" class="<?php echo $CREATEHIDDEN; ?>">
<?php
    if ($SIDEBAR) :
?>
						<label class="form-label" for="passwordinput"><?php echo I18n::_('Password (recommended)'); ?></label>
<?php
    endif;
?>
						<div class="input-group">
							<input type="password" id="passwordinput"<?php echo $SIDEBAR ? '' : ' placeholder="' . I18n::_('Password (recommended)') . '" aria-label="' . I18n::_('Password (recommended)') . '"'; ?> class="form-control input-password" />
							<button class="btn btn-pb btn-icon toggle-password" type="button" title="<?php echo I18n::_('Show password'); ?>" aria-label="<?php echo I18n::_('Show password'); ?>">
								<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#eye" /></svg>
							</button>
							<button class="btn btn-pb btn-icon generate-password" type="button" title="<?php echo I18n::_('Generate password'); ?>" aria-label="<?php echo I18n::_('Generate password'); ?>">
								<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#repeat" /></svg>
							</button>
						</div>
					</div>
<?php
endif;
if ($SIDEBAR) :
?>
					<hr />
<?php
endif;
?>
<?php
$OPTIONSBLOCK = ob_get_clean();
ob_start();
?>
					<button id="sendbutton" type="button" tabindex="2" class="<?php echo $CREATEHIDDEN; ?> btn btn-primary" title="<?php echo I18n::_('Hit %s+s to create the document, storing it on %s', I18n::getCopyHotkey(), I18n::_($NAME)); ?>" aria-keyshortcuts="Control+S Meta+S">
						<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#cloud-upload" /></svg> <?php echo I18n::_('Create'), PHP_EOL; ?>
					</button>
<?php
$SENDBLOCK = ob_get_clean();
?>
<?php
ob_start();
?>
						<a href="#" id="deletelink" class="btn btn-pb">
							<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#trash" /></svg>
							<span class="pb-btn-text"></span>
						</a>
						<div id="copyShortcutHint" class="hidden">
							<button type="button" id="copyShortcutHintBtn" class="btn btn-pb"><svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#copy" /></svg> <?php echo I18n::_('Copy'); ?></button>
						</div>
						<button id="clonebutton" type="button" class="hidden btn btn-pb">
							<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#copy" /></svg> <span class="pb-btn-text"><?php echo I18n::_('Clone'); ?></span>
						</button>
						<button id="rawtextbutton" type="button" class="hidden btn btn-pb">
							<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#filetype-txt" /></svg> <span class="pb-btn-text"><?php echo I18n::_('Raw text'); ?></span>
						</button>
						<button id="downloadtextbutton" type="button" class="hidden btn btn-pb">
							<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#download" /></svg> <span class="pb-btn-text"><?php echo I18n::_('Save document'); ?></span>
						</button>
<?php
if ($EMAIL) :
?>
						<button id="emaillink" type="button" class="hidden btn btn-pb">
							<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#envelope" /></svg> <span class="pb-btn-text"><?php echo I18n::_('Email'); ?></span>
						</button>
<?php
endif;
if ($QRCODE) :
?>
						<button id="qrcodelink" type="button" data-bs-toggle="modal" data-bs-target="#qrcodemodal" class="hidden btn btn-pb">
							<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#qr-code" /></svg> <span class="pb-btn-text"><?php echo I18n::_('QR code'); ?></span>
						</button>
<?php
endif;
?>
<?php
$VIEWBLOCK = ob_get_clean();
ob_start();
if ($FILEUPLOAD) :
?>
					<div id="attach" class="<?php echo $CREATEHIDDEN; ?>">
						<div id="pb-attach-panel" class="collapse">
							<div id="splitdropbox" class="split-drop-inner"
								data-remove-label="<?php echo I18n::encode(I18n::_('Remove attachment')); ?>"
								data-empty-label="<?php echo I18n::encode(I18n::_('This file is empty (0 bytes). If it should have content, add it with click-to-browse instead.')); ?>"
								data-unreadable-label="<?php echo I18n::encode(I18n::_('Could not read: %s. The browser did not give access to the dragged file(s). Click here to choose them with the file dialog instead.', '%s')); ?>">
								<div id="filewrap" class="split-filewrap">
									<input type="file" id="file" name="file" class="visually-hidden" multiple />
									<label for="file" class="split-drop-prompt">
										<svg width="24" height="24" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#cloud-upload" /></svg>
										<span><?php echo I18n::_('Drag & drop files here, paste an image, or click to browse'); ?></span>
									</label>
									<div id="dragAndDropFileName" class="visually-hidden" aria-hidden="true"></div>
									<ul id="splitfilelist" class="split-filelist" aria-live="polite"></ul>
								</div>
								<div id="customattachment" class="hidden d-flex flex-column"></div>
								<a id="fileremovebutton" href="#" class="split-remove-all"><?php echo I18n::_('Remove attachment'); ?></a>
							</div>
						</div>
					</div>
<?php
endif;
$ATTACHBLOCK = ob_get_clean();
?>
		<main class="flex-grow-1">
			<section id="messages">
<?php
if (!empty($NOTICE)) :
?>
				<div role="alert" class="alert alert-info">
					<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#info-circle" /></svg>
					<?php echo I18n::encode($NOTICE), PHP_EOL; ?>
				</div>
<?php
endif;
?>
				<div id="remainingtime" role="alert" class="hidden alert alert-info">
					<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#fire" /></svg>
				</div>
				<div id="status" role="alert" class="d-flex align-items-center gap-2 alert alert-<?php echo $ISDELETED ? 'success' : 'info'; echo empty($STATUS) ? ' hidden' : '' ?>">
					<div>
						<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#info-circle" /></svg>
						<?php echo I18n::encode($STATUS), PHP_EOL; ?>
					</div>
<?php
if ($ISDELETED) :
?>
					<button type="button" class="btn btn-pb ms-auto" id="new-from-alert">
						<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#repeat" /></svg>
						<?php echo I18n::_('Start over'), PHP_EOL; ?>
					</button>
<?php
endif;
?>
				</div>
				<div class="pb-error-row">
					<div id="errormessage" role="alert" class="<?php echo empty($ERROR) ? 'hidden' : '' ?> alert alert-danger">
						<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#exclamation-triangle" /></svg>
						<?php echo I18n::encode($ERROR), PHP_EOL; ?>
					</div>
					<a href="./" class="reloadlink btn btn-pb"><svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#file-earmark" /></svg> <?php echo I18n::_('New'); ?></a>
				</div>
				<noscript>
					<div id="noscript" role="alert" class="alert alert-warning">
						<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#exclamation-circle" /></svg>
						<?php echo I18n::_('JavaScript is required for %s to work. Sorry for the inconvenience.', I18n::_($NAME)), PHP_EOL; ?>
					</div>
				</noscript>
				<div id="oldnotice" role="alert" class="hidden alert alert-danger">
					<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#exclamation-triangle" /></svg>
					<?php echo I18n::_('%s requires a modern browser to work.', I18n::_($NAME)), PHP_EOL; ?>
					<a href="https://www.mozilla.org/firefox/">Firefox</a>,
					<a href="https://www.opera.com/">Opera</a>,
					<a href="https://www.google.com/chrome">Chrome</a>…<br />
					<span class="small"><?php echo I18n::_('For more information <a href="%s">see this FAQ entry</a>.', 'https://github.com/PrivateBin/PrivateBin/wiki/FAQ#why-does-it-show-me-the-error-privatebin-requires-a-modern-browser-to-work'); ?></span>
				</div>
<?php
if ($HTTPWARNING) :
?>
				<div id="httpnotice" role="alert" class="hidden alert alert-danger">
					<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#exclamation-triangle" /></svg>
					<?php echo I18n::_('This website is using an insecure connection! Please only use it for testing.'); ?><br />
					<span class="small"><?php echo I18n::_('For more information <a href="%s">see this FAQ entry</a>.', 'https://github.com/PrivateBin/PrivateBin/wiki/FAQ#why-does-it-show-me-an-error-about-an-insecure-connection'); ?></span>
				</div>
				<div id="insecurecontextnotice" role="alert" class="hidden alert alert-danger">
					<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#exclamation-triangle" /></svg>
					<?php echo I18n::_('Your browser may require an HTTPS connection to support the WebCrypto API. Try <a href="%s">switching to HTTPS</a>.', $HTTPSLINK), PHP_EOL; ?>
				</div>
<?php
endif;
?>
				<div id="pastesuccess" class="hidden">
					<div role="alert" class="alert alert-success d-flex flex-wrap align-items-center gap-2">
						<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#check" /></svg>
						<div id="pastelink"></div>
<?php
if (!empty($URLSHORTENER)) :
?>
						<button id="shortenbutton" data-shortener="<?php echo I18n::encode($URLSHORTENER); ?>"
								<?php if ($SHORTENBYDEFAULT) : ?>
								data-autoshorten="true"
								<?php endif; ?>
								type="button" class="btn btn-pb<?php echo $SHORTENBYDEFAULT ? ' hidden' : ''; ?>"
						>
							<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#send" /></svg> <?php echo I18n::_('Shorten URL'), PHP_EOL; ?>
						</button>
<?php
endif;
?>
						<button id="copyLink" type="button" class="btn btn-pb">
							<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#copy" /></svg> <?php echo I18n::_('Copy link') ?>
						</button>
<?php
if (!empty($URLSHORTENER)) :
?>
						<p class="pb-alert-note">
							<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#exclamation-circle" /></svg>
							<?php if ($SHORTENBYDEFAULT) : ?>
								<?php echo I18n::_('URL shortener is enabled by default.'), PHP_EOL; ?>
							<?php endif; ?>
							<?php echo I18n::_('URL shortener may expose your decrypt key in URL.'), PHP_EOL; ?>
						</p>
<?php
endif;
?>
					</div>
				</div>
			</section>
			<div class="pb-layout">
				<section id="composer" class="pb-card">
					<div class="pb-card-head">
						<div id="editorTabs" class="btn-group pb-segment <?php echo $CREATEHIDDEN; ?>" role="tablist" aria-label="<?php echo I18n::_('Editor'); ?> / <?php echo I18n::_('Preview'); ?>">
							<button type="button" class="btn active" id="messageedit" role="tab" aria-selected="true"><?php echo I18n::_('Editor'); ?></button>
							<button type="button" class="btn" id="messagepreview" role="tab" aria-selected="false"><?php echo I18n::_('Preview'); ?></button>
						</div>
<?php
if (!$SIDEBAR) :
    echo $FORMATTERBLOCK, $VIEWBLOCK;
endif;
?>
					</div>
					<div class="pb-sheet">
						<div id="loadconfirmmodal" class="modal pb-inline-dialog" tabindex="-1" data-bs-backdrop="false" role="alert" aria-hidden="true">
							<div class="modal-dialog">
								<div class="modal-content">
									<div class="modal-header">
										<span class="pb-secret-icon"><svg width="22" height="22" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#eye-slash" /></svg></span>
								<p class="modal-title"><?php echo I18n::_('This secret message can only be displayed once. Would you like to see it now?') ?></p>
										<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="<?php echo I18n::_('Close') ?>"></button>
									</div>
									<div class="modal-body">
										<button id="loadconfirm-open-now" type="button" class="btn btn-primary" data-bs-dismiss="modal"><svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#cloud-download" /></svg> <?php echo I18n::_('Yes, see it') ?></button>
									</div>
								</div>
							</div>
						</div>
						<div id="placeholder" class="hidden"><?php echo I18n::_('+++ no document text +++'); ?></div>
						<div id="attachmentPreview" class="text-center hidden"></div>
<?php
if ($FILEUPLOAD) :
?>
						<div id="attachment" class="hidden"></div>
<?php
endif;
?>
						<div id="prettymessage" class="hidden">
							<pre id="prettyprint" class="prettyprint linenums:1"></pre>
						</div>
						<div id="plaintext" class="hidden"></div>
						<textarea id="message" name="message" cols="80" rows="25" aria-label="<?php echo I18n::_('Document text'); ?>" spellcheck="false" tabindex="1" class="form-control <?php echo $CREATEHIDDEN; ?>"></textarea>
					</div>
<?php
if ($SIDEBAR) :
    echo $ATTACHBLOCK;
else :
?>
					<div class="pb-card-foot">
<?php
    echo $ATTACHBLOCK;
?>
						<button class="btn btn-pb pb-toggle pb-options-toggle" type="button" data-bs-toggle="collapse" data-bs-target="#pb-options" aria-expanded="false" aria-controls="pb-options"><?php echo I18n::_('Options'); ?></button>
						<div id="pb-options" class="pb-options collapse">
<?php
    echo $OPTIONSBLOCK;
?>
						</div>
<?php
    echo $SENDBLOCK;
?>
					</div>
<?php
endif;
?>
				</section>
<?php
if ($SIDEBAR) :
?>
				<aside id="options-panel" aria-label="<?php echo I18n::_('Options'); ?>">
<?php
    echo $FORMATTERBLOCK, $OPTIONSBLOCK, $SENDBLOCK, $VIEWBLOCK;
?>
				</aside>
<?php
endif;
?>
			</div>
			<section>
				<div id="discussion" class="hidden">
					<h4><?php echo I18n::_('Discussion'); ?></h4>
					<div id="commentcontainer"></div>
				</div>
			</section>
			<section>
				<div id="noscript" role="alert" class="alert alert-info noscript-hide">
					<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#exclamation-circle" /></svg>
					<?php echo I18n::_('Loading…'); ?><br />
					<span class="small"><?php echo I18n::_('In case this message never disappears please have a look at <a href="%s">this FAQ for information to troubleshoot</a>.', 'https://github.com/PrivateBin/PrivateBin/wiki/FAQ#why-does-the-loading-message-not-go-away'); ?></span>
				</div>
			</section>
		</main>
		<footer class="mt-auto">
<?php
if ($FOOTER === 'name') :
?>
			<p class="pb-footer-name"><?php echo I18n::_($NAME); ?></p>
<?php
else :
?>
			<div class="pb-footer">
				<p class="pb-footer-title"><strong><?php echo I18n::_($NAME); ?></strong> <?php echo $VERSION; ?><br /><?php echo I18n::_('Because ignorance is bliss'); ?></p>
				<p id="aboutbox">
					<?php echo sprintf(
                        I18n::_('%s is a minimalist, open source online pastebin where the server has zero knowledge of stored data. Data is encrypted/decrypted %sin the browser%s using 256 bits AES.',
                            I18n::_($NAME),
                            '%s', '%s'
                        ),
                        '<i>', '</i>'), ' ', $INFO, PHP_EOL;
                    ?>
				</p>
			</div>
<?php
endif;
?>
		</footer>
		<div id="serverdata" class="hidden" aria-hidden="true">
			<div id="templates">
				<article id="commenttemplate" class="comment">
					<div class="commentmeta">
						<span class="nickname">name</span>
						<span class="commentdate">0000-00-00</span>
					</div>
					<div class="commentdata">c</div>
					<button class="btn btn-pb"><?php echo I18n::_('Reply'); ?></button>
				</article>
				<p id="commenttailtemplate" class="comment comment-tail">
					<button class="btn btn-pb"><?php echo I18n::_('Add comment'); ?></button>
				</p>
				<div id="replytemplate" class="reply hidden">
					<textarea id="replymessage" class="replymessage form-control" cols="80" rows="5"></textarea>
					<input type="text" id="nickname" class="form-control" title="<?php echo I18n::_('Optional nickname…'); ?>" placeholder="<?php echo I18n::_('Optional nickname…'); ?>" />
					<button id="replybutton" class="btn btn-primary"><?php echo I18n::_('Post comment'); ?></button>
					<div id="replystatus" role="alert" class="statusmessage hidden alert">
						<svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#info-circle" /></svg>
					</div>
				</div>
				<div id="attachmenttemplate" class="hidden pb-file">
					<a class="btn btn-pb" title="<?php echo I18n::_('Download attachment'); ?>"><svg width="16" height="16" fill="currentColor" aria-hidden="true"><use href="img/bootstrap-icons.svg#download" /></svg><span class="visually-hidden"><?php echo I18n::_('Download attachment'); ?></span><span></span></a>
				</div>
			</div>
		</div>
<?php
if ($FILEUPLOAD) :
?>
		<div id="dropzone" class="hidden" tabindex="-1" aria-hidden="true"></div>
<?php
endif;
?>
	</body>
</html>
