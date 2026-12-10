<?php declare(strict_types=1);

use PHPUnit\Framework\TestCase;
use PrivateBin\I18n;
use PrivateBin\View;

class ViewTest extends TestCase
{
    private static $error = 'foo bar';

    private static $status = '!*#@?$+';

    private static $is_deleted = false;

    private static $formatters = [
        'plaintext'          => 'Plain Text',
        'syntaxhighlighting' => 'Source Code',
        'markdown'           => 'Markdown',
    ];

    private static $formatter_default = 'plaintext';

    private static $expire = [
        '5min'  => '5 minutes',
        '1hour' => '1 hour',
        'never' => 'Never',
    ];

    private static $expire_default = '1hour';

    private static $version = 'Version 1.2.3';

    private $_content = [];

    private $_page;

    public function setUp(): void
    {
        /* Setup Routine */
        $page = new View;
        $page->assign('NAME', 'PrivateBinTest');
        $page->assign('BASEPATH', '');
        $page->assign('ERROR', self::$error);
        $page->assign('STATUS', self::$status);
        $page->assign('ISDELETED', self::$is_deleted);
        $page->assign('VERSION', self::$version);
        $page->assign('DISCUSSION', true);
        $page->assign('OPENDISCUSSION', true);
        $page->assign('MARKDOWN', true);
        $page->assign('SYNTAXHIGHLIGHTING', true);
        $page->assign('SYNTAXHIGHLIGHTINGTHEME', 'sons-of-obsidian');
        $page->assign('FORMATTER', self::$formatters);
        $page->assign('FORMATTERDEFAULT', self::$formatter_default);
        $page->assign('BURNAFTERREADINGSELECTED', false);
        $page->assign('PASSWORD', true);
        $page->assign('FILEUPLOAD', false);
        $page->assign('INFO', 'example');
        $page->assign('NOTICE', 'example');
        $page->assign('LANGUAGESELECTION', '');
        $page->assign('LANGUAGES', I18n::getLanguageLabels(I18n::getAvailableLanguages()));
        $page->assign('EXPIRE', self::$expire);
        $page->assign('EXPIREDEFAULT', self::$expire_default);
        $page->assign('URLSHORTENER', '');
        $page->assign('QRCODE', true);
        $page->assign('EMAIL', true);
        $page->assign('HTTPWARNING', true);
        $page->assign('HTTPSLINK', 'https://example.com/');
        $page->assign('COMPRESSION', 'zlib');
        $page->assign('CSPHEADER', 'default-src \'none\'');
        $page->assign('SRI', []);
        $this->_page = $page;

        foreach (new DirectoryIterator(PATH . 'tpl') as $file) {
            if ($file->getExtension() === 'php') {
                $template = $file->getBasename('.php');
                ob_start();
                $page->draw($template);
                $this->_content[$template] = ob_get_contents();
                ob_end_clean();
            }
        }
    }

    public function testTemplateRendersCorrectly()
    {
        foreach ($this->_content as $template => $content) {
            $this->assertMatchesRegularExpression(
                '#<div[^>]+id="errormessage"[^>]*>.*' . self::$error . '#s',
                $content,
                $template . ': outputs error correctly'
            );
            if ($template === 'shortenerproxy') {
                // shortenerproxy template only displays error message
                continue;
            }
            $this->assertMatchesRegularExpression(
                '#<[^>]+id="password"[^>]*>#',
                $content,
                $template . ': password available if configured'
            );
            $this->assertMatchesRegularExpression(
                '#<input[^>]+id="opendiscussion"[^>]*checked="checked"[^>]*>#',
                $content,
                $template . ': checked discussion if configured'
            );
            $this->assertMatchesRegularExpression(
                '#<[^>]+id="opendiscussionoption"[^>]*>#',
                $content,
                $template . ': discussions available if configured'
            );
            // testing version number in JS address, since other instances may not be present in different templates
            $this->assertMatchesRegularExpression(
                '#<script[^>]+src="js/privatebin.js\\?' . rawurlencode(self::$version) . '"[^>]*>#',
                $content,
                $template . ': outputs version correctly'
            );
        }
    }

    public function testBootstrap5RetryButtonStartsHiddenInItsListItem()
    {
        $this->assertArrayHasKey('bootstrap5', $this->_content);
        $this->assertMatchesRegularExpression(
            '#<li class="nav-item d-flex flex-lg-row flex-column hidden">\s*'
            . '<button id="retrybutton" type="button" class="reloadlink hidden\b#',
            $this->_content['bootstrap5'],
            'bootstrap5: retry button stays inside an initially hidden list item'
        );
    }

    private function _renderModern(array $options): string
    {
        $this->_page->assign('TEMPLATEOPTIONS', $options);
        ob_start();
        $this->_page->draw('modern');
        return ob_get_clean();
    }

    public function testModernTemplateDefaultOptions()
    {
        $content = $this->_renderModern([]);
        $this->assertStringContainsString('<img alt="" src="img/icon.svg" height="28" />', $content, 'uses default logo');
        $this->assertStringNotContainsString('pb-logo-dark', $content, 'no dark logo by default');
        $this->assertStringNotContainsString('data-accent', $content, 'no accent by default');
        $this->assertStringNotContainsString('css/custom', $content, 'no additional stylesheet by default');
    }

    public function testModernTemplateStylesheet()
    {
        $content = $this->_renderModern(['stylesheet' => 'css/custom/brand.css']);
        $this->assertMatchesRegularExpression(
            '#<link[^>]+rel="stylesheet"[^>]+href="css/modern/privatebin\.css\?[^"]+"[^>]*>.*' .
            '<link[^>]+rel="stylesheet"[^>]+href="css/custom/brand\.css\?' . rawurlencode(self::$version) . '"[^>]*>#s',
            $content,
            'loads additional stylesheet after the one of the template, with cache buster'
        );
    }

    public function testModernTemplateOptions()
    {
        $content = $this->_renderModern([
            'logo'      => 'img/custom/logo.svg',
            'logo_dark' => 'img/custom/logo-dark.svg',
            'accent'    => 'blue',
        ]);
        $this->assertMatchesRegularExpression('#<html[^>]+data-accent="blue"#', $content, 'sets accent');
        $this->assertStringContainsString('src="img/custom/logo.svg" height="28" class="pb-logo-light"', $content, 'uses configured logo');
        $this->assertStringContainsString('src="img/custom/logo-dark.svg" height="28" class="pb-logo-dark"', $content, 'uses configured dark logo');
        $this->assertStringNotContainsString('img/icon.svg', $content, 'replaces default logo');
    }

    public function testModernTemplateEncodesOptions()
    {
        $content = $this->_renderModern([
            'stylesheet' => '"><script>alert(3)</script>',
            'logo'       => '"><script>alert(1)</script>',
            'accent'     => '"><script>alert(2)</script>',
        ]);
        $this->assertStringNotContainsString('<script>alert', $content, 'encodes option values');
    }

    private function _renderMono(string $template, array $options = [], string $operation = ''): string
    {
        $this->_page->assign('TEMPLATEOPTIONS', $options);
        $this->_page->assign('OPERATION', $operation);
        ob_start();
        $this->_page->draw($template);
        return ob_get_clean();
    }

    public function testMonoFocusTemplate()
    {
        foreach ([[], ['contrast' => 'unknown'], ['contrast' => 1]] as $options) {
            $content = $this->_renderMono('mono', $options);
            $this->assertMatchesRegularExpression('#<html[^>]+data-layout="card" data-contrast="normal"#', $content, 'card layout, normal contrast by default');
        }
        $this->assertStringContainsString('href="css/mono/mono.css?', $content, 'loads its stylesheet');
        $this->assertMatchesRegularExpression('#<script[^>]+src="js/mono\.js\?#', $content, 'loads its script');
        $this->assertStringNotContainsString('id="options-panel"', $content, 'no side panel');
        $this->assertMatchesRegularExpression('#<div class="pb-card-head">.*<div id="formatter"#s', $content, 'format is in the card head');
        $this->assertMatchesRegularExpression(
            '#<div class="pb-card-foot">\s*<button[^>]+data-bs-target="\#pb-options"[^>]*>.*<div id="pb-options" class="pb-options collapse">.*<div id="expiration".*</div>\s*<button id="sendbutton"#s',
            $content,
            'options sit in a collapsible block, the create button follows it'
        );
        $this->assertDoesNotMatchRegularExpression('#<nav id="topbar".*id="clonebutton".*</nav>#s', $content, 'document actions are not in the top bar');
        $this->assertMatchesRegularExpression(
            '#<div class="pb-card-head">.*id="deletelink".*id="copyShortcutHintBtn".*id="clonebutton".*id="qrcodelink".*</div>\s*<div class="pb-sheet">#s',
            $content,
            'document actions, delete and copy are in the card head'
        );
        $this->assertMatchesRegularExpression('#<div id="pastelink"></div>\s*<button id="copyLink"#', $content, 'copy link sits in the success message');

        $content = $this->_renderMono('mono', ['contrast' => 'high']);
        $this->assertMatchesRegularExpression('#<html[^>]+data-contrast="high"#', $content, 'high contrast');
    }

    public function testMonoSideTemplate()
    {
        $content = $this->_renderMono('mono-sidebar');
        $this->assertMatchesRegularExpression('#<html[^>]+data-layout="sidebar"#', $content, 'sidebar layout');
        $this->assertStringNotContainsString('pb-card-foot', $content, 'no card footer');
        $this->assertMatchesRegularExpression(
            '#<aside id="options-panel"[^>]*>.*<div id="formatter".*<div id="expiration".*id="sendbutton".*id="deletelink".*id="copyShortcutHintBtn".*id="clonebutton".*</aside>#s',
            $content,
            'format, options, create button and document actions are in the side panel'
        );
        $this->assertSame(1, substr_count($content, 'id="sendbutton"'), 'create button exists once');
        $this->assertSame(1, substr_count($content, 'id="clonebutton"'), 'clone button exists once');
    }

    public function testMonoFormatter()
    {
        $content = $this->_renderMono('mono');
        $this->assertMatchesRegularExpression('#<select id="pasteFormatter" name="pasteFormatter" class="visually-hidden"#', $content, 'the select of privatebin.js stays');
        $this->assertSame(
            count(self::$formatters),
            preg_match_all('#<input type="radio" class="btn-check" name="pasteFormatterChoice" id="pasteFormatter-([a-z]+)" value="\1"#', $content),
            'one radio button per formatter'
        );
        $this->assertSame(1, preg_match_all('#<input type="radio"[^>]+name="pasteFormatterChoice"[^>]+checked="checked"#', $content, $matches), 'one formatter is checked');
        $this->assertStringContainsString('value="' . self::$formatter_default . '"', $matches[0][0], 'the default formatter is checked');
        $this->assertMatchesRegularExpression('#<button type="button" class="btn active" id="messageedit"#', $content, 'editor tab is a button');
    }

    public function testMonoFooterOption()
    {
        foreach ([[], ['footer' => 'unknown'], ['footer' => 'full']] as $options) {
            $this->assertStringContainsString('id="aboutbox"', $this->_renderMono('mono', $options), 'full footer by default');
        }
        $content = $this->_renderMono('mono', ['footer' => 'name']);
        $this->assertStringNotContainsString('id="aboutbox"', $content, 'no project description');
        $this->assertMatchesRegularExpression('#<footer[^>]*>\s*<p class="pb-footer-name">[^<]+</p>\s*</footer>#', $content, 'only the name');
    }

    public function testMonoFirstState()
    {
        $content = $this->_renderMono('mono', [], 'view');
        $this->assertMatchesRegularExpression('#<html[^>]+data-page="create"#', $content, 'page to create a document');
        foreach (['formatter', 'expiration', 'burnafterreadingoption', 'opendiscussionoption', 'password', 'sendbutton', 'newbutton', 'editorTabs', 'message'] as $id) {
            $this->assertDoesNotMatchRegularExpression('#id="' . $id . '"[^>]*class="[^"]*\bhidden\b#', $content, $id . ' is shown right away');
        }
        $this->assertMatchesRegularExpression('#id="loadingindicator" class="[^"]*\bhidden\b#', $content, 'nothing is loading');

        $content = $this->_renderMono('mono-sidebar', [], 'read');
        $this->assertMatchesRegularExpression('#<html[^>]+data-page="document"#', $content, 'page of a document');
        $this->assertMatchesRegularExpression('#id="sendbutton"[^>]*class="[^"]*\bhidden\b#', $content, 'no create button');
        $this->assertDoesNotMatchRegularExpression('#id="loadingindicator" class="[^"]*\bhidden\b#', $content, 'the document is loading');

        $content = $this->_renderMono('mono', [], 'delete');
        $this->assertMatchesRegularExpression('#<html[^>]+data-page="other"#', $content, 'other page');
        $this->assertMatchesRegularExpression('#id="sendbutton"[^>]*class="[^"]*\bhidden\b#', $content, 'no create button');
    }

    public function testMonoTemplateEncodesOptions()
    {
        $content = $this->_renderMono('mono', ['contrast' => '"><script>alert(1)</script>', 'footer' => '"><script>alert(2)</script>']);
        $this->assertStringNotContainsString('<script>alert', $content, 'does not output option values');
    }

    public function testMissingTemplate()
    {
        $test = new View;
        $this->expectException(Exception::class);
        $this->expectExceptionCode(80);
        $test->draw('123456789 does not exist!');
    }

    public function testInvalidTemplate()
    {
        $test = new View;
        $this->expectException(Exception::class);
        $this->expectExceptionCode(81);
        $test->draw('../index');
    }
}
