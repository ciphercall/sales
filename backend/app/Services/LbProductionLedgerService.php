<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use App\Models\LbFarmProduction;

class LbProductionLedgerService
{
    /**
     * Create a new ledger entry for a production transaction.
     *
     * @param int $sectorId
     * @param int $productId
     * @param int $transactionId
     * @param string $trType
     * @param string $date
     * @param float $qty
     * @param string $remarks
     * @return bool
     */
    public function createFeedLedgerEntry00000(
        $sectorId,
        $productId,
        $transactionId,
        $trType,
        $date,
        $qty,
        $remarks,
        $categoryId = null,
        $subCategoryId = null,
        $childCategoryId = null
    ) {
        // Fetch the last closing balance (previous row's closing balance)
        $lastClosingBalance = DB::table('lb_production_ledgers')
            ->where('sectorId', $sectorId)
            ->where('productId', $productId)
            ->where('status', 'approved')
            ->orderBy('id', 'desc')  // Get the last entry
            ->value('closingBalance');

        // If no previous closing balance exists, start with 0
        if ($lastClosingBalance === null) {
            $lastClosingBalance = 0;
        }

        // Calculate the new closing balance by adding the current qty to the last closing balance
        $newClosingBalance = $lastClosingBalance + $qty;

        // Insert the new data into the lb_production_ledgers table
        return DB::table('lb_production_ledgers')->insert([
            'sectorId' => $sectorId,
            'productId' => $productId,
            'transactionId' => $transactionId,  // Reference the production record
            'trType' => $trType,  // Transaction type
            'date' => $date,
            'qty' => $qty,
            'closingBalance' => $newClosingBalance,  // Updated cumulative balance after qty adjustment
            'remarks' => $remarks,
            'appBy' => auth()->id(),  // Authenticated user's ID
            'status' => 'approved',  // Set the status to approved
            'categoryId'      => $categoryId,
            'subCategoryId'   => $subCategoryId,
            'childCategoryId' => $childCategoryId,
            'created_at' => now(),
            'updated_at' => now()
        ]);
    }

    public function createFeedLedgerEntry(
        $sectorId,
        $productId,
        $transactionId,
        $trType,
        $date,
        $qty,
        $pcsQty = null,
        $remarks,
        $categoryId = null,
        $subCategoryId = null,
        $childCategoryId = null
    ) {
        // Fetch the last closing balance (previous row's closing balance)
        $lastClosingBalance = DB::table('lb_production_ledgers')
            ->where('sectorId', $sectorId)
            ->where('productId', $productId)
            ->where('status', 'approved')
            ->orderBy('id', 'desc')  // Get the last entry
            ->value('closingBalance');

        // Fetch the last pcs closing balance
        $lastPcsClosingBalance = DB::table('lb_production_ledgers')
            ->where('sectorId', $sectorId)
            ->where('productId', $productId)
            ->where('status', 'approved')
            ->orderBy('id', 'desc')
            ->value('pcsClosingBalance');

        // If no previous closing balance exists, start with 0
        if ($lastClosingBalance === null) {
            $lastClosingBalance = 0;
        }

        // If no previous pcs closing balance exists, start with 0
        if ($lastPcsClosingBalance === null) {
            $lastPcsClosingBalance = 0;
        }

        // pcsQty null হলে 0
        $pcsQty = $pcsQty ?? 0;

        // Calculate the new closing balance by adding the current qty
        $newClosingBalance = $lastClosingBalance + $qty;

        // Calculate PCS closing balance
        $newPcsClosingBalance = $lastPcsClosingBalance + $pcsQty;

        // Insert the new data into the lb_production_ledgers table
        return DB::table('lb_production_ledgers')->insert([
            'sectorId' => $sectorId,
            'productId' => $productId,
            'transactionId' => $transactionId,  // Reference the production record
            'trType' => $trType,  // Transaction type
            'date' => $date,

            'qty' => $qty,

            // NEW
            'pcsQty' => $pcsQty,

            'lockQty' => 0,

            // NEW
            'lockPcsQty' => 0,

            'closingBalance' => $newClosingBalance,

            // NEW
            'pcsClosingBalance' => $newPcsClosingBalance,

            'remarks' => $remarks,
            'appBy' => auth()->id(),  // Authenticated user's ID
            'status' => 'approved',  // Set the status to approved

            'categoryId' => $categoryId,
            'subCategoryId' => $subCategoryId,
            'childCategoryId' => $childCategoryId,

            'created_at' => now(),
            'updated_at' => now()
        ]);
    }

    public function createFeedTransferLedgerEntry0000(
        $sectorId,
        $productId,
        $transactionId,
        $trType,
        $date,
        $qty,
        $remarks,
        $categoryId = null,
        $subCategoryId = null,
        $childCategoryId = null
    ) {
        return DB::table('lb_production_ledgers')->insert([
            'sectorId' => $sectorId,
            'productId' => $productId,
            'transactionId' => $transactionId,  // Reference the production record
            'trType' => $trType,  // Transaction type
            'date' => $date,
            'qty' => -$qty,
            'lockQty' => $qty,
            'remarks' => $remarks,
            'appBy' => auth()->id(),  // Authenticated user's ID
            'status' => 'pending',  // Set the status to pending initially
            'categoryId'      => $categoryId,
            'subCategoryId'   => $subCategoryId,
            'childCategoryId' => $childCategoryId,
            'created_at' => now(),
            'updated_at' => now()
        ]);
    }

    public function createFeedTransferLedgerEntry(
        $sectorId,
        $productId,
        $transactionId,
        $trType,
        $date,
        $qty,
        $remarks,
        $categoryId = null,
        $subCategoryId = null,
        $childCategoryId = null,
        $pcsQty = null
    ) {
        // NEW PCS
        $pcsQty = $pcsQty ?? 0;

        return DB::table('lb_production_ledgers')->insert([
            'sectorId' => $sectorId,
            'productId' => $productId,
            'transactionId' => $transactionId,  // Reference the production record
            'trType' => $trType,  // Transaction type
            'date' => $date,

            'qty' => -$qty,
            'lockQty' => $qty,

            // NEW PCS
            'pcsQty' => -$pcsQty,
            'lockPcsQty' => $pcsQty,

            'remarks' => $remarks,
            'appBy' => auth()->id(),  // Authenticated user's ID
            'status' => 'pending',  // Set the status to pending initially

            'categoryId' => $categoryId,
            'subCategoryId' => $subCategoryId,
            'childCategoryId' => $childCategoryId,

            'created_at' => now(),
            'updated_at' => now()
        ]);
    }



    public function createFeedStockAdjLedgerEntry0000($sectorId, $productId, $transactionId, $trType, $date, $qty, $remarks)
    {
        return DB::table('lb_production_ledgers')->insert([
            'sectorId' => $sectorId,
            'productId' => $productId,
            'transactionId' => $transactionId,  // Reference the production record
            'trType' => $trType,  // Transaction type
            'date' => $date,
            'qty' => $qty,
            'lockQty' => 0,
            'remarks' => $remarks,
            'appBy' => auth()->id(),  // Authenticated user's ID
            'status' => 'approved',  // Set the status to pending initially
            'created_at' => now(),
            'updated_at' => now()
        ]);
    }

    public function createFeedStockAdjLedgerEntry00000(
        $sectorId,
        $productId,
        $transactionId,
        $trType,
        $date,
        $qty,
        $remarks,
        $categoryId = null,
        $subCategoryId = null,
        $childCategoryId = null
    ) {
        return DB::table('lb_production_ledgers')->insert([
            'sectorId'        => $sectorId,
            'productId'       => $productId,
            'transactionId'   => $transactionId,
            'trType'          => $trType,
            'date'            => $date,
            'qty'             => $qty,
            'lockQty'         => 0,
            'remarks'         => $remarks,
            'appBy'           => auth()->id(),
            'status'          => 'approved',
            'categoryId'      => $categoryId,
            'subCategoryId'   => $subCategoryId,
            'childCategoryId' => $childCategoryId,
            'created_at'      => now(),
            'updated_at'      => now(),
        ]);
    }

    public function createFeedStockAdjLedgerEntry(
        $sectorId,
        $productId,
        $transactionId,
        $trType,
        $date,
        $qty,
        $remarks,
        $categoryId = null,
        $subCategoryId = null,
        $childCategoryId = null,
        $pcsQty = null
    ) {
        // NEW PCS
        $pcsQty = $pcsQty ?? 0;

        return DB::table('lb_production_ledgers')->insert([
            'sectorId'         => $sectorId,
            'productId'        => $productId,
            'transactionId'    => $transactionId,
            'trType'            => $trType,
            'date'              => $date,

            // Existing KG
            'qty'               => $qty,
            'lockQty'           => 0,

            // NEW PCS
            'pcsQty'            => $pcsQty,
            'lockPcsQty'        => 0,

            'remarks'           => $remarks,
            'appBy'             => auth()->id(),
            'status'            => 'approved',
            'categoryId'        => $categoryId,
            'subCategoryId'     => $subCategoryId,
            'childCategoryId'   => $childCategoryId,
            'created_at'        => now(),
            'updated_at'        => now(),
        ]);
    }

    public function createFeedStockAdjLedgerEntryAdd000($sectorId, $productId, $transactionId, $trType, $date, $qty, $remarks)
    {
        return DB::table('lb_production_ledgers')->insert([
            'sectorId' => $sectorId,
            'productId' => $productId,
            'transactionId' => $transactionId,  // Reference the production record
            'trType' => $trType,  // Transaction type
            'date' => $date,
            'qty' => $qty,
            'lockQty' => 0,
            'remarks' => $remarks,
            'appBy' => auth()->id(),  // Authenticated user's ID
            'status' => 'approved',  // Set the status to pending initially
            'created_at' => now(),
            'updated_at' => now()
        ]);
    }

    public function createFeedStockAdjLedgerEntryAdd(
        $sectorId,
        $productId,
        $transactionId,
        $trType,
        $date,
        $qty,
        $remarks,
        $pcsQty = null
    ) {
        // PCS null হলে 0
        $pcsQty = $pcsQty ?? 0;

        return DB::table('lb_production_ledgers')->insert([
            'sectorId'      => $sectorId,
            'productId'     => $productId,
            'transactionId' => $transactionId,
            'trType'        => $trType,
            'date'          => $date,

            // Existing KG
            'qty'           => $qty,
            'lockQty'       => 0,

            // NEW PCS
            'pcsQty'        => $pcsQty,
            'lockPcsQty'    => 0,

            'remarks'       => $remarks,
            'appBy'         => auth()->id(),
            'status'        => 'approved',
            'created_at'    => now(),
            'updated_at'    => now(),
        ]);
    }


    public function createFeedReceiveLedgerEntry0000(
        $sectorId,
        $productId,
        $transactionId,
        $trType,
        $date,
        $trqty,
        $remarks,
        $categoryId = null,
        $subCategoryId = null,
        $childCategoryId = null
    ) {

        $lastClosingBalance = DB::table('lb_production_ledgers')
            ->where('sectorId', $sectorId)
            ->where('productId', $productId)
            ->where('status', 'approved')
            ->orderBy('id', 'desc')  // Get the last entry
            ->value('closingBalance');

        // If no previous closing balance exists, start with 0
        if ($lastClosingBalance === null) {
            $lastClosingBalance = 0;
        }

        // Calculate the new closing balance by adding the current qty to the last closing balance
        $newClosingBalance = $lastClosingBalance + $trqty;
        // dd($newClosingBalance);

        return DB::table('lb_production_ledgers')->insert([
            'sectorId' => $sectorId,
            'productId' => $productId,
            'transactionId' => $transactionId,  // Reference the production record
            'trType' => $trType,  // Transaction type
            'date' => $date,
            'qty' => $trqty,
            'closingBalance' => $newClosingBalance,  // Updated cumulative balance after qty adjustment
            'categoryId'      => $categoryId,
            'subCategoryId'   => $subCategoryId,
            'childCategoryId' => $childCategoryId,
            'remarks' => $remarks,
            'appBy' => auth()->id(),  // Authenticated user's ID
            'status' => 'approved',  // Set the status to pending initially
            'created_at' => now(),
            'updated_at' => now()
        ]);
    }

    public function createFeedReceiveLedgerEntry(
        $sectorId,
        $productId,
        $transactionId,
        $trType,
        $date,
        $trqty,
        $remarks,
        $categoryId = null,
        $subCategoryId = null,
        $childCategoryId = null,
        $trPcsQty = null
    ) {
        // NEW PCS
        $trPcsQty = $trPcsQty ?? 0;

        $lastClosingBalance = DB::table('lb_production_ledgers')
            ->where('sectorId', $sectorId)
            ->where('productId', $productId)
            ->where('status', 'approved')
            ->orderBy('id', 'desc')  // Get the last entry
            ->value('closingBalance');

        // NEW PCS: Last PCS closing balance
        $lastPcsClosingBalance = DB::table('lb_production_ledgers')
            ->where('sectorId', $sectorId)
            ->where('productId', $productId)
            ->where('status', 'approved')
            ->orderBy('id', 'desc')
            ->value('pcsClosingBalance');

        // If no previous closing balance exists, start with 0
        if ($lastClosingBalance === null) {
            $lastClosingBalance = 0;
        }

        // NEW PCS
        if ($lastPcsClosingBalance === null) {
            $lastPcsClosingBalance = 0;
        }

        // Calculate the new closing balance by adding the current qty
        $newClosingBalance = $lastClosingBalance + $trqty;

        // NEW PCS
        $newPcsClosingBalance =
            $lastPcsClosingBalance + $trPcsQty;

        // dd($newClosingBalance);

        return DB::table('lb_production_ledgers')->insert([
            'sectorId' => $sectorId,
            'productId' => $productId,
            'transactionId' => $transactionId,  // Reference the production record
            'trType' => $trType,  // Transaction type
            'date' => $date,

            'qty' => $trqty,

            // NEW PCS
            'pcsQty' => $trPcsQty,

            'closingBalance' => $newClosingBalance,

            // NEW PCS
            'pcsClosingBalance' => $newPcsClosingBalance,

            // Approved receive, no lock
            'lockPcsQty' => 0,

            'categoryId' => $categoryId,
            'subCategoryId' => $subCategoryId,
            'childCategoryId' => $childCategoryId,

            'remarks' => $remarks,
            'appBy' => auth()->id(),  // Authenticated user's ID
            'status' => 'approved',  // Set the status to pending initially

            'created_at' => now(),
            'updated_at' => now()
        ]);
    }

    public function getFeedTotalClosingBalance0000($sectorId, $productId)
    {
        // Get the latest closing balance from lb_stocks based on the most recent trDate
        $lastClosingBalance = DB::table('lb_stocks')
            ->where('sectorId', $sectorId)
            ->where('productId', $productId)
            ->orderBy('trDate', 'desc') // Get the most recent date
            ->value('closing');

        // Sum the lockQty from lb_production_ledgers based on conditions
        $totalLockQty = DB::table('lb_production_ledgers')
            ->where('sectorId', $sectorId)
            ->where('productId', $productId)
            ->where('trType', 'productionTransfer')
            ->where('status', 'pending')
            ->sum('lockQty');

        // If no closing balance exists, default it to 0
        $closingBalance = $lastClosingBalance ?? 0;

        return [
            'closingBalance' => $closingBalance,
            'lockQty' => $totalLockQty
        ];
    }

    public function getFeedTotalClosingBalance($sectorId, $productId)
    {
        // Get the latest closing balance from lb_stocks based on the most recent trDate
        $lastClosingBalance = DB::table('lb_stocks')
            ->where('sectorId', $sectorId)
            ->where('productId', $productId)
            ->orderBy('trDate', 'desc') // Get the most recent date
            ->value('closing');

        // NEW: Get latest PCS closing balance
        $lastPcsClosingBalance = DB::table('lb_stocks')
            ->where('sectorId', $sectorId)
            ->where('productId', $productId)
            ->orderBy('trDate', 'desc')
            ->value('pcsClosingBalance');

        // Sum the lockQty from lb_production_ledgers based on conditions
        $totalLockQty = DB::table('lb_production_ledgers')
            ->where('sectorId', $sectorId)
            ->where('productId', $productId)
            ->where('trType', 'productionTransfer')
            ->where('status', 'pending')
            ->sum('lockQty');

        // NEW: Sum PCS lock qty
        $totalLockPcsQty = DB::table('lb_production_ledgers')
            ->where('sectorId', $sectorId)
            ->where('productId', $productId)
            ->where('trType', 'productionTransfer')
            ->where('status', 'pending')
            ->sum('lockPcsQty');

        // If no closing balance exists, default it to 0
        $closingBalance = $lastClosingBalance ?? 0;

        // NEW: If no PCS closing balance exists, default it to 0
        $pcsClosingBalance = $lastPcsClosingBalance ?? 0;

        return [
            'closingBalance' => $closingBalance,
            'lockQty' => $totalLockQty,

            // NEW PCS
            'pcsClosingBalance' => $pcsClosingBalance,
            'lockPcsQty' => $totalLockPcsQty,
        ];
    }



    public function lockQty0000($sectorId, $productId, $qty)
    {
        // Assuming you have a field `lockedQty` in your lb_production_ledgers or a related table
        DB::table('lb_production_ledgers')
            ->where('sectorId', $sectorId)
            ->where('productId', $productId)
            ->orderBy('id', 'desc')  // Get the last entry
            ->increment('lockQty', $qty);  // Add the locked quantity
    }

    public function lockQty(
        $sectorId,
        $productId,
        $qty,
        $pcsQty = null
    ) {
        // NEW PCS
        $pcsQty = $pcsQty ?? 0;

        // Assuming you have a field `lockedQty` in your lb_production_ledgers or a related table
        DB::table('lb_production_ledgers')
            ->where('sectorId', $sectorId)
            ->where('productId', $productId)
            ->orderBy('id', 'desc')  // Get the last entry
            ->increment('lockQty', $qty);  // Add the locked quantity

        // NEW PCS
        DB::table('lb_production_ledgers')
            ->where('sectorId', $sectorId)
            ->where('productId', $productId)
            ->orderBy('id', 'desc')
            ->increment('lockPcsQty', $pcsQty);
    }
}
