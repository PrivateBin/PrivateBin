<?php declare(strict_types=1);

use PHPUnit\Framework\TestCase;
use PrivateBin\Request;

class RequestTest extends TestCase
{
    public function reset()
    {
        $_SERVER = [];
        $_GET = [];
        $_POST = [];
    }

    /**
     * Returns random query safe characters.
     *
     * @access public
     * @return string
     */
    public function getRandomQueryChars()
    {
        $queryChars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ=-_.!~*()';
        $queryCharCount = strlen($queryChars) - 1;
        $resultLength = random_int(1, 10);
        $result = '';
        for ($i = 0; $i < $resultLength; ++$i) {
            $result .= $queryChars[random_int(0, $queryCharCount)];
        }
        return $result;
    }

    public function testView()
    {
        $this->reset();
        $_SERVER['REQUEST_METHOD'] = 'GET';
        $request = new Request;
        $this->assertFalse($request->isJsonApiCall(), 'is HTML call');
        $this->assertEquals('view', $request->getOperation());
    }

    /**
     * @dataProvider provideRequestUris
     */
    public function testRequestUriValidation($uri, $expected)
    {
        $this->reset();
        if ($uri !== null) {
            $_SERVER['REQUEST_URI'] = $uri;
        }
        $request = new Request;
        $this->assertSame($expected, $request->getRequestUri());
    }

    public function provideRequestUris()
    {
        return [
            [null, '/'],
            ['/', '/'],
            ['/path/to/privatebin?query=value', '/path/to/privatebin'],
            ['?query=value', '/'],
            ['http://[', '/'],
        ];
    }

    public function testRead()
    {
        $this->reset();
        $id = Helper::getRandomId();
        $_SERVER['REQUEST_METHOD'] = 'GET';
        $_SERVER['QUERY_STRING'] = $id;
        $_GET[$id] = '';
        $request = new Request;
        $this->assertFalse($request->isJsonApiCall(), 'is HTML call');
        $this->assertEquals($id, $request->getParam('pasteid'));
        $this->assertEquals('read', $request->getOperation());
    }

    /**
     * paste IDs are 8 bytes hex encoded strings, if unlucky, this turns into
     * a numeric string that PHP will cast to an int, for example in array keys
     * @see https://www.php.net/manual/en/language.types.array.php
     */
    public function testReadNumeric()
    {
        $this->reset();
        $id = '1234567812345678';
        $_SERVER['REQUEST_METHOD'] = 'GET';
        $_SERVER['QUERY_STRING'] = $id;
        $_GET[$id] = '';
        $request = new Request;
        $this->assertFalse($request->isJsonApiCall(), 'is HTML call');
        $this->assertEquals($id, $request->getParam('pasteid'));
        $this->assertEquals('read', $request->getOperation());
    }

    public function testDelete()
    {
        $this->reset();
        $id = Helper::getRandomId();
        $_SERVER['REQUEST_METHOD'] = 'GET';
        $_GET['pasteid'] = $id;
        $_GET['deletetoken'] = 'bar';
        $request = new Request;
        $this->assertFalse($request->isJsonApiCall(), 'is HTML call');
        $this->assertEquals('delete', $request->getOperation());
        $this->assertEquals($id, $request->getParam('pasteid'));
        $this->assertEquals('bar', $request->getParam('deletetoken'));
    }

    public function testApiCreate()
    {
        $this->reset();
        $_SERVER['REQUEST_METHOD'] = 'PUT';
        $_SERVER['HTTP_X_REQUESTED_WITH'] = 'JSONHttpRequest';
        $file = Helper::createTempFile();
        file_put_contents($file, '{"ct":"foo"}');
        Request::setInputStream($file);
        $request = new Request;
        unlink($file);
        $this->assertTrue($request->isJsonApiCall(), 'is JSON API call');
        $this->assertEquals('create', $request->getOperation());
        $this->assertEquals('foo', $request->getParam('ct'));
    }

    public function testApiCreateAlternative()
    {
        $this->reset();
        $_SERVER['REQUEST_METHOD'] = 'POST';
        $_SERVER['HTTP_ACCEPT'] = 'application/json, text/javascript, */*; q=0.01';
        $file = Helper::createTempFile();
        file_put_contents($file, '{"ct":"foo"}');
        Request::setInputStream($file);
        $request = new Request;
        $this->assertTrue($request->isJsonApiCall(), 'is JSON API call');
        $this->assertEquals('create', $request->getOperation());
        $this->assertEquals('foo', $request->getParam('ct'));
    }

    public function testApiRead()
    {
        $this->reset();
        $id = Helper::getRandomId();
        $_SERVER['REQUEST_METHOD'] = 'GET';
        $_SERVER['HTTP_ACCEPT'] = 'application/json, text/javascript, */*; q=0.01';
        $_SERVER['QUERY_STRING'] = $id;
        $_GET[$id] = '';
        $request = new Request;
        $this->assertTrue($request->isJsonApiCall(), 'is JSON API call');
        $this->assertEquals($id, $request->getParam('pasteid'));
        $this->assertEquals('read', $request->getOperation());
    }

    public function testApiDelete()
    {
        $this->reset();
        $id = Helper::getRandomId();
        $_SERVER['REQUEST_METHOD'] = 'POST';
        $_SERVER['HTTP_X_REQUESTED_WITH'] = 'JSONHttpRequest';
        $_SERVER['QUERY_STRING'] = $id;
        $_GET = [$id => ''];
        $file = Helper::createTempFile();
        file_put_contents($file, '{"deletetoken":"bar"}');
        Request::setInputStream($file);
        $request = new Request;
        $this->assertTrue($request->isJsonApiCall(), 'is JSON API call');
        $this->assertEquals('delete', $request->getOperation());
        $this->assertEquals($id, $request->getParam('pasteid'));
        $this->assertEquals('bar', $request->getParam('deletetoken'));
    }

    public function testApiCreateOverSizelimitSkipsDecoding()
    {
        $this->reset();
        $_SERVER['REQUEST_METHOD'] = 'POST';
        $_SERVER['HTTP_X_REQUESTED_WITH'] = 'JSONHttpRequest';
        $file = Helper::createTempFile();
        file_put_contents($file, '{"ct":"foo","padding":"' . str_repeat('x', 100) . '"}');
        Request::setInputStream($file);
        $request = new Request(10);
        unlink($file);
        $this->assertTrue($request->isJsonApiCall(), 'is JSON API call');
        $this->assertEquals('create', $request->getOperation());
        $this->assertEquals('', $request->getParam('ct'), 'oversized body is not decoded');
    }

    public function testApiCreateExactlyAtSizelimit()
    {
        $this->reset();
        $_SERVER['REQUEST_METHOD'] = 'POST';
        $_SERVER['HTTP_X_REQUESTED_WITH'] = 'JSONHttpRequest';
        $file = Helper::createTempFile();
        file_put_contents($file, '{"ct":"foo"}');
        Request::setInputStream($file);
        $request = new Request(12);
        unlink($file);
        $this->assertEquals('create', $request->getOperation());
        $this->assertEquals('foo', $request->getParam('ct'), 'body at the sizelimit is decoded');
    }

    public function testApiDeleteOverSizelimit()
    {
        $this->reset();
        $_SERVER['REQUEST_METHOD'] = 'DELETE';
        $_SERVER['HTTP_X_REQUESTED_WITH'] = 'JSONHttpRequest';
        $file = Helper::createTempFile();
        file_put_contents($file, '{"deletetoken":"' . str_repeat('x', 100) . '"}');
        Request::setInputStream($file);
        $request = new Request(10);
        unlink($file);
        $this->assertTrue($request->isJsonApiCall(), 'is JSON API call');
        // the DELETE method is unambiguous, so the request still routes to
        // delete even though the oversized body is not decoded
        $this->assertEquals('delete', $request->getOperation());
        $this->assertEquals('', $request->getParam('deletetoken'), 'oversized body is not decoded');
    }

    public function testApiDeleteWithinSizelimit()
    {
        $this->reset();
        $id = Helper::getRandomId();
        $_SERVER['REQUEST_METHOD'] = 'DELETE';
        $_SERVER['HTTP_X_REQUESTED_WITH'] = 'JSONHttpRequest';
        $_SERVER['QUERY_STRING'] = $id;
        $_GET = [$id => ''];
        $file = Helper::createTempFile();
        file_put_contents($file, '{"deletetoken":"bar"}');
        Request::setInputStream($file);
        $request = new Request(10485760);
        unlink($file);
        $this->assertEquals('delete', $request->getOperation());
        $this->assertEquals($id, $request->getParam('pasteid'));
        $this->assertEquals('bar', $request->getParam('deletetoken'));
    }

    public function testPostGarbage()
    {
        $this->reset();
        $_SERVER['REQUEST_METHOD'] = 'POST';
        $file = Helper::createTempFile();
        file_put_contents($file, random_bytes(256));
        Request::setInputStream($file);
        $request = new Request;
        unlink($file);
        $this->assertFalse($request->isJsonApiCall(), 'is HTML call');
        $this->assertEquals('create', $request->getOperation());
    }

    public function testPostScalarJson()
    {
        // a valid JSON scalar body (number, boolean or quoted string) must not
        // be treated as a set of parameters, so that it is rejected cleanly
        // instead of triggering a type error further down
        foreach (['1', '0.0', 'true', 'false', '"example"'] as $scalar) {
            $this->reset();
            $_SERVER['REQUEST_METHOD'] = 'POST';
            $_SERVER['HTTP_X_REQUESTED_WITH'] = 'JSONHttpRequest';
            $file = Helper::createTempFile();
            file_put_contents($file, $scalar);
            Request::setInputStream($file);
            $request = new Request;
            unlink($file);
            $this->assertTrue($request->isJsonApiCall(), 'is JSON API call');
            $this->assertEquals('create', $request->getOperation());
            $this->assertEquals('', $request->getParam('ct'), "scalar body {$scalar} yields no parameters");
        }
    }

    /**
     * @dataProvider provideInvalidRoutingParameters
     */
    public function testPostInvalidRoutingParameters($parameters)
    {
        $this->reset();
        $_SERVER['REQUEST_METHOD'] = 'POST';
        $_SERVER['HTTP_X_REQUESTED_WITH'] = 'JSONHttpRequest';
        $file = Helper::createTempFile();
        file_put_contents($file, json_encode($parameters));
        Request::setInputStream($file);
        $request = new Request;
        unlink($file);
        $this->assertSame('create', $request->getOperation());
    }

    public function provideInvalidRoutingParameters()
    {
        return [
            [['pasteid' => '0123456789abcdef', 'deletetoken' => ['invalid']]],
            [['pasteid' => '0123456789abcdef', 'deletetoken' => 123]],
            [['pasteid' => ['0123456789abcdef'], 'deletetoken' => 'invalid']],
            [['jsonld' => ['paste']]],
            [['link' => ['https://example.com/'], 'shortenviayourls' => true]],
            [['link' => 123, 'shortenviashlink' => true]],
        ];
    }

    public function testReadWithNegotiation()
    {
        $this->reset();
        $id = Helper::getRandomId();
        $_SERVER['REQUEST_METHOD'] = 'GET';
        $_SERVER['HTTP_ACCEPT'] = 'text/html,text/html; charset=UTF-8,application/xhtml+xml, application/xml;q=0.9,*/*;q=0.8, text/csv,application/json';
        $_SERVER['QUERY_STRING'] = $id;
        $_GET[$id] = '';
        $request = new Request;
        $this->assertFalse($request->isJsonApiCall(), 'is HTML call');
        $this->assertEquals($id, $request->getParam('pasteid'));
        $this->assertEquals('read', $request->getOperation());
    }

    public function testReadWithXhtmlNegotiation()
    {
        $this->reset();
        $id = Helper::getRandomId();
        $_SERVER['REQUEST_METHOD'] = 'GET';
        $_SERVER['HTTP_ACCEPT'] = 'application/xhtml+xml,text/html,text/html; charset=UTF-8, application/xml;q=0.9,*/*;q=0.8, text/csv,application/json';
        $_SERVER['QUERY_STRING'] = $id;
        $_GET[$id] = '';
        $request = new Request;
        $this->assertFalse($request->isJsonApiCall(), 'is HTML call');
        $this->assertEquals($id, $request->getParam('pasteid'));
        $this->assertEquals('read', $request->getOperation());
    }

    public function testApiReadWithNegotiation()
    {
        $this->reset();
        $id = Helper::getRandomId();
        $_SERVER['REQUEST_METHOD'] = 'GET';
        $_SERVER['HTTP_ACCEPT'] = 'text/plain,text/csv, application/xml;q=0.9, application/json, text/html,text/html; charset=UTF-8,application/xhtml+xml, */*;q=0.8';
        $_SERVER['QUERY_STRING'] = $id;
        $_GET[$id] = '';
        $request = new Request;
        $this->assertTrue($request->isJsonApiCall(), 'is JSON Api call');
        $this->assertEquals($id, $request->getParam('pasteid'));
        $this->assertEquals('read', $request->getOperation());
    }

    public function testReadWithFailedNegotiation()
    {
        $this->reset();
        $id = Helper::getRandomId();
        $_SERVER['REQUEST_METHOD'] = 'GET';
        $_SERVER['HTTP_ACCEPT'] = 'text/plain,text/csv, application/xml;q=0.9, */*;q=0.8';
        $_SERVER['QUERY_STRING'] = $id;
        $_GET[$id] = '';
        $request = new Request;
        $this->assertFalse($request->isJsonApiCall(), 'is HTML call');
        $this->assertEquals($id, $request->getParam('pasteid'));
        $this->assertEquals('read', $request->getOperation());
    }

    public function testPasteIdExtraction()
    {
        $this->reset();
        $id = Helper::getRandomId();
        $path = '/' . $this->getRandomQueryChars() . '/';
        $queryParams = [$id];
        $queryParamCount = random_int(1, 5);
        for ($i = 0; $i < $queryParamCount; ++$i) {
            array_push($queryParams, $this->getRandomQueryChars());
        }
        shuffle($queryParams);
        $_SERVER['REQUEST_METHOD'] = 'GET';
        $_SERVER['QUERY_STRING'] = implode('&', $queryParams);
        $_SERVER['REQUEST_URI'] = $path . '?' . $_SERVER['QUERY_STRING'];
        $_GET[$id] = '';
        $request = new Request;
        $this->assertEquals($id, $request->getParam('pasteid'));
        $this->assertEquals($path, $request->getRequestUri());
    }
}
