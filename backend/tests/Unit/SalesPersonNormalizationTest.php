<?php

namespace Tests\Unit;

use App\Http\Requests\Chicks\ChicksSaleRequest;
use App\Http\Requests\Feed\FeedDraftRequest;
use App\Http\Requests\Feed\FeedOrderRequest;
use App\Http\Requests\LiveBird\LbOrderRequest;
use App\Http\Requests\SalesDraftRequest;
use App\Http\Requests\SalesOrderRequest;
use Illuminate\Http\Request;
use Tests\TestCase;

class SalesPersonNormalizationTest extends TestCase
{
    public static function saleRequestClasses(): array
    {
        return [
            'chicks' => [ChicksSaleRequest::class],
            'feed order' => [FeedOrderRequest::class],
            'feed draft' => [FeedDraftRequest::class],
            'sales order' => [SalesOrderRequest::class],
            'sales draft' => [SalesDraftRequest::class],
            'live bird order' => [LbOrderRequest::class],
        ];
    }

    private function normalize(string $requestClass, array $payload): array
    {
        $request = $requestClass::create('/', 'POST', $payload);
        $request->setContainer($this->app);

        $prepare = new \ReflectionMethod($request, 'prepareForValidation');
        $prepare->setAccessible(true);
        $prepare->invoke($request);

        return $request->all();
    }

    /**
     * @dataProvider saleRequestClasses
     */
    public function test_integer_sales_person_is_normalized_to_string(string $requestClass): void
    {
        $this->assertSame('123', $this->normalize($requestClass, ['salesPerson' => 123])['salesPerson']);
    }

    /**
     * @dataProvider saleRequestClasses
     */
    public function test_numeric_string_sales_person_is_trimmed(string $requestClass): void
    {
        $this->assertSame('123', $this->normalize($requestClass, ['salesPerson' => ' 123 '])['salesPerson']);
    }

    /**
     * @dataProvider saleRequestClasses
     */
    public function test_empty_sales_person_becomes_null(string $requestClass): void
    {
        $this->assertNull($this->normalize($requestClass, ['salesPerson' => ''] )['salesPerson']);
        $this->assertNull($this->normalize($requestClass, ['salesPerson' => '   '])['salesPerson']);
    }

    /**
     * @dataProvider saleRequestClasses
     */
    public function test_null_and_missing_sales_person_are_left_alone(string $requestClass): void
    {
        $this->assertNull($this->normalize($requestClass, ['salesPerson' => null])['salesPerson']);
        $this->assertArrayNotHasKey('salesPerson', $this->normalize($requestClass, []));
    }

    /**
     * @dataProvider saleRequestClasses
     */
    public function test_array_sales_person_is_not_coerced_into_a_string(string $requestClass): void
    {
        $result = $this->normalize($requestClass, ['salesPerson' => ['123']]);

        $this->assertIsArray($result['salesPerson']);
        $this->assertSame(['123'], $result['salesPerson']);
    }

    /**
     * @dataProvider saleRequestClasses
     */
    public function test_normalized_value_is_a_string_for_the_validation_rule(string $requestClass): void
    {
        $request = $requestClass::create('/', 'POST', ['salesPerson' => 123]);
        $request->setContainer($this->app);

        $prepare = new \ReflectionMethod($request, 'prepareForValidation');
        $prepare->setAccessible(true);
        $prepare->invoke($request);

        $this->assertIsString($request->input('salesPerson'));
        $this->assertSame('123', $request->input('salesPerson'));
    }
}
