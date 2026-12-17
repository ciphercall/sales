<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

class ChicksProductionLedgerService
{
    /**
     * Create a new ledger entry for a production transaction.
     *
     * @param int $hatcheryId
     * @param int $productId
     * @param string $transactionId
     * @param int $breedId
     * @param string $trType
     * @param string $date
     * @param string $approxQty
     * @param float $finalQty
     * @param string $batchNo
     * @param string|null $remarks
     * @return bool
     */
    public function createChicksLedgerEntry($hatcheryId, $productId, $transactionId, $breedId, $trType, $date, $approxQty, $finalQty, $batchNo, $remarks)
    {
        return DB::table('chicks_production_ledgers')->insert([
            'hatcheryId'    => $hatcheryId,
            'productId'     => $productId,
            'transactionId' => $transactionId,
            'breedId'     => $breedId,
            'trType'        => $trType,
            'date'          => $date,
            'approxQty'     => $approxQty,
            'finalQty'      => $finalQty,
            'batchNo'      => $batchNo,
            'remarks'       => $remarks,
            'appBy'         => auth()->id(),
            'created_at'    => now(),
            'updated_at'    => now(),
        ]);
    }


    public function createChicksStockAdjLedgerEntry(
        $hatcheryId,
        $productId,
        $transactionId, // e.g. "CAJ25070001"
        $breedId,
        $trType,
        $date,
        $qty,
        $batchNo,
        $remarks
    ) {
        return DB::table('chicks_production_ledgers')->insert([
            'hatcheryId'    => $hatcheryId,
            'productId'     => $productId,
            'transactionId' => $transactionId,
            'breedId'       => $breedId,
            'trType'        => $trType,
            'date'          => $date,
            'approxQty'     => $qty,
            'finalQty'      => 0,
            'batchNo'       => $batchNo,
            'remarks'       => $remarks,
            'appBy'         => auth()->id(),
            'created_at'    => now(),
            'updated_at'    => now()
        ]);
    }

    public function createChicksStockAdjLedgerEntryAdd(
        $hatcheryId,
        $productId,
        $transactionId, // e.g. "CAJ25070001"
        $breedId,
        $trType,
        $date,
        $qty,
        $batchNo,
        $remarks
    ) {
        return DB::table('chicks_production_ledgers')->insert([
            'hatcheryId'    => $hatcheryId,
            'productId'     => $productId,
            'transactionId' => $transactionId,
            'breedId'       => $breedId,
            'trType'        => $trType,
            'date'          => $date,
            'approxQty'     => $qty,
            'finalQty'      => 0,
            'batchNo'       => $batchNo,
            'remarks'       => $remarks,
            'appBy'         => auth()->id(),
            'created_at'    => now(),
            'updated_at'    => now()
        ]);
    }

    public function consumeFinalizedByBatch(
        int    $sectorId,
        int    $productId,
        string $batchNo,
        float  $qty,                // => saleQty পাঠাবে
    ): int {
        return DB::transaction(function () use ($sectorId, $productId, $batchNo, $qty) {
            // Lock the finalized stock row for this batch
            $row = DB::table('chicks_stocks')
                ->whereNull('deleted_at')
                ->where('sectorId',  $sectorId)
                ->where('productId', $productId)
                ->where('batchNo',   $batchNo)
                ->where('stockType', 'finalized')
                ->lockForUpdate()
                ->first();

            if (!$row) {
                throw new \RuntimeException("Finalized stock not found for sector=$sectorId, product=$productId, batch=$batchNo");
            }

            $available = (float) $row->closing;
            $need      = (float) $qty;

            if ($need <= 0) {
                throw new \InvalidArgumentException('Quantity must be > 0');
            }

            if ($available < $need) {
                throw new \RuntimeException("Insufficient stock. Available={$available}, Need={$need}");
            }

            // Direct closing reduce; no new record
            DB::table('chicks_stocks')
              ->where('id', $row->id)
              ->update([
                  'closing'    => DB::raw('closing - ' . ($need)),
                  'updated_at' => now(),
              ]);

            return (int)$row->id;
        });
    }

    /**
     * Sales Return/Adjust IN: finalized স্টকে closing বাড়াবে (direct update)
     */
    public function addBackToFinalizedByBatch(
        int    $sectorId,
        int    $productId,
        string $batchNo,
        float  $qty
    ): int {
        return DB::transaction(function () use ($sectorId, $productId, $batchNo, $qty) {
            $row = DB::table('chicks_stocks')
                ->whereNull('deleted_at')
                ->where('sectorId',  $sectorId)
                ->where('productId', $productId)
                ->where('batchNo',   $batchNo)
                ->where('stockType', 'finalized')
                ->lockForUpdate()
                ->first();

            if (!$row) {
                throw new \RuntimeException("Finalized stock not found for sector=$sectorId, product=$productId, batch=$batchNo");
            }

            if ($qty <= 0) {
                throw new \InvalidArgumentException('Quantity must be > 0');
            }

            DB::table('chicks_stocks')
              ->where('id', $row->id)
              ->update([
                  'closing'    => DB::raw('closing + ' . ($qty)),
                  'updated_at' => now(),
              ]);

            return (int)$row->id;
        });
    }
}
