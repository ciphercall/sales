<?php

namespace App\Services\Integration\Scm;


use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

class ScmVendorLookupService
{
    public function getVendorMap(): Collection
    {
        return Cache::remember('scm_public_vendor_map', 300, function () {

            try {
                $response = Http::acceptJson()
                    ->timeout(10)
                    ->get(
                        rtrim((string) config('services.scm.base_url'), '/') . '/api/v2/public/vendors'
                    );

                if (!$response->successful()) {
                    return collect();
                }

                $vendors = $response->json('data') ?? [];

                return collect($vendors)->keyBy(function ($vendor) {
                    return (string) ($vendor['id'] ?? '');
                });
            } catch (\Throwable $e) {
                return collect();
            }
        });
    }

    public function find($vendorId): ?array
    {
        if (!$vendorId) {
            return null;
        }

        return $this->getVendorMap()
            ->get((string) $vendorId);
    }
}
