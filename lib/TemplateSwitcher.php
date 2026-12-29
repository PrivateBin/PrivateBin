<?php declare(strict_types=1);
/**
 * PrivateBin
 *
 * a zero-knowledge paste bin
 *
 * @link      https://github.com/PrivateBin/PrivateBin
 * @copyright 2012 Sébastien Sauvage (sebsauvage.net)
 * @license   https://www.opensource.org/licenses/zlib-license.php The zlib/libpng License
 */

namespace PrivateBin;

/**
 * TemplateSwitcher
 *
 * switch between templates
 */
class TemplateSwitcher
{
    /**
     * default template
     *
     * @access protected
     * @static
     * @var    string
     */
    protected static string $_templateFallback = 'bootstrap5';

    /**
     * available templates
     *
     * @access protected
     * @static
     * @var    array
     */
    protected static array $_availableTemplates = [];

    /**
     * set available templates
     *
     * @access public
     * @static
     * @param  array $templates
     */
    public static function setAvailableTemplates(array $templates): void
    {
        self::$_availableTemplates = $templates;
    }

    /**
     * set the default template
     *
     * @access public
     * @static
     * @param  string $template
     */
    public static function setTemplateFallback(string $template): void
    {
        if (self::isTemplateAvailable($template)) {
            self::$_templateFallback = $template;
        } else {
            error_log('failed to set "' . $template . '" as a fallback, it needs to be added to the list of `availabletemplates` in the configuration file');
        }
    }

    /**
     * get user selected template or fallback
     *
     * @access public
     * @static
     * @return string
     */
    public static function getTemplate(): string
    {
        if (
            array_key_exists('template', $_COOKIE) &&
            is_string($_COOKIE['template'])
        ) {
            $template = basename($_COOKIE['template']);
            if (self::isTemplateAvailable($template)) {
                return $template;
            }
        }
        return self::$_templateFallback;
    }

    /**
     * check if the given template is available
     *
     * @access public
     * @static
     * @param  string $template
     * @return bool
     */
    public static function isTemplateAvailable(string $template): bool
    {
        return in_array($template, self::$_availableTemplates, true);
    }
}
