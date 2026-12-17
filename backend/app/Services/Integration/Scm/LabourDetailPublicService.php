<?php

namespace App\Services\Integration\Scm;

use App\Models\LabourDetail;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class LabourDetailPublicService
{
    /**
     * Create Labour Detail from external/public API payload.
     */
    public function create(array $data): LabourDetail
    {
        return DB::transaction(function () use ($data) {

            $createdById = $this->resolveUserId($data['crBy'] ?? null, 'crBy');
            $approvedById = $this->resolveUserId($data['appBy'] ?? null, 'appBy');

            $labourDetail = LabourDetail::create([
                /*
                 * External nested payload
                 * labInfo.id -> labourId
                 */
                'labourId' => data_get($data, 'labInfo.id'),

                /*
                 * depot.id -> depotId
                 */
                'depotId' => data_get($data, 'depot.id'),

                /*
                 * unit.id -> unitId
                 */
                'unitId' => data_get($data, 'unit.id'),

                'transactionId' => $data['transactionId'] ?? null,

                'transactionType' => $data['transactionType'] ?? null,

                'workType' => $data['workType'] ?? null,

                'tDate' => $data['tDate'] ?? null,

                'qty' => $data['qty'] ?? 0,

                'bAmount' => $data['bAmount'] ?? 0,

                /*
                 * DB needs User ID
                 */
                'crBy' => $createdById,

                'appBy' => $approvedById,

                'payStatus' => $data['payStatus'] ?? null,

                'note' => $data['note'] ?? null,

                'status' => $data['status'] ?? 'pending',
            ]);

            /*
             * Load relations for LabourDetailResource
             */
            return $labourDetail->load([
                'labInfo',
                'depot',
                'unit',
                'createdBy',
                'approvedBy',
            ]);
        });
    }

    /**
     * crBy / appBy can be:
     *
     * 1. User ID
     * 2. User Name
     */
    private function resolveUserId($value, string $field): ?int
    {
        if ($value === null || $value === '') {
            return null;
        }

        /*
         * If external system sends user ID
         */
        if (is_numeric($value)) {
            $userId = (int) $value;

            if (!User::where('id', $userId)->exists()) {
                throw ValidationException::withMessages([
                    $field => [
                        "User ID {$userId} not found.",
                    ],
                ]);
            }

            return $userId;
        }

        /*
         * External system sends:
         * "Nazrul Islam Liton"
         * "User Name"
         */
        $userId = User::where('name', trim($value))
            ->value('id');

        if (!$userId) {
            throw ValidationException::withMessages([
                $field => [
                    "User '{$value}' not found.",
                ],
            ]);
        }

        return (int) $userId;
    }
}
