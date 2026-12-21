<?php declare(strict_types=1);

use Aws\Command;
use Aws\History;
use Aws\Middleware;
use Aws\MockHandler;
use Aws\Result;
use Aws\S3\Exception\S3Exception;
use Aws\S3\S3Client;
use PHPUnit\Framework\TestCase;
use PrivateBin\Data\S3Storage;

/**
 * @requires function Aws\History::start
 * @requires function Aws\Result::toArray
 */
class S3StorageTest extends TestCase
{
    /**
     * @param array $responses
     * @param History|null $history
     * @return S3Storage
     */
    private function getStorage(array $responses, &$history = null)
    {
        $mock = new MockHandler($responses);
        $client = new S3Client([
            'region'      => 'us-east-1',
            'version'     => 'latest',
            'credentials' => ['key' => 'test', 'secret' => 'test'],
            'handler'     => $mock,
        ]);
        if ($history !== null) {
            $client->getHandlerList()->appendAttempt(Middleware::history($history), 'history');
        }
        $storage = new S3Storage([
            'region'  => 'us-east-1',
            'version' => 'latest',
            'bucket'  => 'test-bucket',
        ]);
        $clientProperty = new ReflectionProperty(S3Storage::class, '_client');
        if (PHP_VERSION_ID < 80100) {
            $clientProperty->setAccessible(true);
        }
        $clientProperty->setValue($storage, $client);
        return $storage;
    }

    public function testDeleteUsesConditionalRequestAndReportsSuccess()
    {
        $history = new History();
        $storage = $this->getStorage([
            new Result(['IsTruncated' => false]),
            new Result(),
        ], $history);

        $this->assertTrue($storage->delete('paste-id'));
        $this->assertCount(2, $history, 'delete does not make a separate existence check');
        $this->assertSame('DeleteObject', $history->getLastCommand()->getName());
        $this->assertSame('*', $history->getLastRequest()->getHeaderLine('If-Match'));
    }

    public function testDeleteReportsFalseWhenConditionalRequestLosesRace()
    {
        $storage = $this->getStorage([
            new Result(['IsTruncated' => false]),
            new S3Exception('Conditional delete failed.', new Command('DeleteObject', [])),
        ]);

        $this->assertFalse($storage->delete('paste-id'));
    }
}
