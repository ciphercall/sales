<?php

namespace App\Services\Feed;

use App\Models\AccountLedgerName;
use App\Models\FeedSaleCommissionPosting;
use App\Models\FeedSaleCommissionAdjustment;
use App\Models\Product;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;

class FeedSaleCommissionAdjustmentService
{
    public function __construct(
        private readonly \App\Services\AccountsDebitService  $accountDebit,
        private readonly \App\Services\AccountsCreditService $accountCredit,
    ) {}

    /**
     * ✅ Return Approved হলে Cashback commission কাটবে (Reverse accounting)
     *
     * RULE:
     * - যদি sale commission posting না থাকে => skip (no insert, no accounts)
     * - amount = Σ (returnBagQty * cashbackPerBag(snapshot))
     * - multiple returns => remaining cap
     * - fertilizer হলে skip (আপনি controller থেকে already skip করছেন, তবু safe)
     */
    public function adjustForApprovedReturn($salesReturn, $feedOrder, $dealerHead): array
    {
        // ✅ idempotent: same return double adjust stop (fast)
        if (FeedSaleCommissionAdjustment::where('sale_return_id', $salesReturn->id)->exists()) {
            return [
                'adjusted' => false,
                'skipped'  => true,
                'reason'   => 'Commission already adjusted for this return.',
            ];
        }

        $companyId = (int)($feedOrder->companyId ?? 2);

        // ✅ only Feed company
        if ($companyId !== 2) {
            return [
                'adjusted' => false,
                'skipped'  => true,
                'reason'   => 'Not Feed company. Skipped commission adjustment.',
            ];
        }

        // ✅ must have return details
        $salesReturn->loadMissing(['saleReturnDetails.product']);

        if ($salesReturn->saleReturnDetails->isEmpty()) {
            return [
                'adjusted' => false,
                'skipped'  => true,
                'reason'   => 'Return has no items. Skipped commission adjustment.',
            ];
        }

        // ✅ find original commission posting (required)
        $posting = FeedSaleCommissionPosting::where('feed_order_id', $feedOrder->id)->first();

        // ✅ Requirement: posting না থাকলে কিছুই হবে না
        if (!$posting || (float)$posting->total_cashback <= 0) {
            return [
                'adjusted' => false,
                'skipped'  => true,
                'reason'   => 'No commission posting found for this sale. No adjustment & no accounts.',
            ];
        }

        // ✅ remaining protect (multiple returns)
        $alreadyAdjusted = (float) FeedSaleCommissionAdjustment::where('feed_order_id', $feedOrder->id)
            ->sum('adjust_amount');

        $remaining = round(((float)$posting->total_cashback - $alreadyAdjusted), 2);

        if ($remaining <= 0) {
            return [
                'adjusted' => false,
                'skipped'  => true,
                'reason'   => 'No remaining commission to adjust.',
            ];
        }

        // ✅ snapshot lines (rate safe)
        $snapLines = is_array($posting->lines) ? $posting->lines : [];
        if (empty($snapLines)) {
            return [
                'adjusted' => false,
                'skipped'  => true,
                'reason'   => 'Commission posting snapshot lines missing. Skipped adjustment.',
            ];
        }

        // Build quick map: productId => cashbackPerBag
        $cashbackMap = [];
        foreach ($snapLines as $sl) {
            $pid = (int)($sl['productId'] ?? 0);
            if ($pid <= 0) continue;
            $cashbackMap[$pid] = (float)($sl['cashbackPerBag'] ?? 0);
        }

        $totalCut = 0.0;
        $cutLines = [];

        foreach ($salesReturn->saleReturnDetails as $rd) {
            $productId = (int)($rd->productId ?? 0);
            $returnQtyKg = (float)($rd->rQty ?? 0); // ✅ your field rQty

            if ($productId <= 0 || $returnQtyKg <= 0) continue;

            $cashbackPerBag = (float)($cashbackMap[$productId] ?? 0);
            if ($cashbackPerBag <= 0) continue; // product has no cashback in original sale

            $product = $rd->product ?: Product::select('id','sizeOrWeight','shortName','name')->find($productId);
            $sizeOrWeight = (float)($product->sizeOrWeight ?? 0);

            if ($sizeOrWeight <= 0) continue;

            $returnBagQty = $returnQtyKg / $sizeOrWeight;

            $amount = round($cashbackPerBag * $returnBagQty, 2);
            if ($amount <= 0) continue;

            $pname = $product->shortName ?? $product->name ?? ('Product#'.$productId);

            $cutLines[] = [
                'productId'       => $productId,
                'productName'     => $pname,
                'returnQtyKg'     => $returnQtyKg,
                'returnBagQty'    => round($returnBagQty, 4),
                'cashbackPerBag'  => $cashbackPerBag,
                'amount'          => $amount,
            ];

            $totalCut += $amount;
        }

        $totalCut = round($totalCut, 2);

        if ($totalCut <= 0) {
            return [
                'adjusted' => false,
                'skipped'  => true,
                'reason'   => 'No cashback applicable for this return items.',
            ];
        }

        // ✅ cap to remaining
        if ($totalCut > $remaining) {
            $totalCut = $remaining;
        }

        // ✅ commission head
        $commissionHead = AccountLedgerName::where('company_id', $companyId)
            ->where('name', 'Feed Sale Commission')
            ->first() ?? AccountLedgerName::find(286);

        if (!$commissionHead) {
            throw new \Exception('Account head "Feed Sale Commission" not found.');
        }

        $voucherNo   = (string)($salesReturn->saleReturnId ?? $salesReturn->id);
        $voucherDate = $salesReturn->returnDate ?? now()->toDateString();
        $voucherType = 'FeedSaleCommissionReturnAdjust';

        try {
            DB::transaction(function () use (
                $salesReturn,
                $feedOrder,
                $dealerHead,
                $commissionHead,
                $companyId,
                $voucherNo,
                $voucherType,
                $voucherDate,
                $totalCut
            ) {
                // re-check (race safe)
                if (FeedSaleCommissionAdjustment::where('sale_return_id', $salesReturn->id)->exists()) {
                    return;
                }

                /**
                 * ✅ Reverse accounting on Return:
                 * - Credit: Feed Sale Commission (expense কমে)
                 * - Debit : Dealer ledger (dealer থেকে কমিশন কাটা)
                 */
                $this->accountCredit->setCreditData(
                    chartOfHeadId: $commissionHead->id,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: $voucherType,
                    voucherDate: $voucherDate,
                    note: "\"{$feedOrder->id}-{$feedOrder->feedId}\" commission cut (credit expense)",
                    credit: $totalCut
                );

                $this->accountDebit->setDebitData(
                    chartOfHeadId: $dealerHead->id,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: $voucherType,
                    voucherDate: $voucherDate,
                    note: "\"{$feedOrder->id}-{$feedOrder->feedId}\" commission cut from dealer (debit dealer)",
                    debit: $totalCut
                );

                // balances (current_balance style)
                $commissionHead->update([
                    'current_balance' => (float)$commissionHead->current_balance - $totalCut
                ]);

                $dealerHead->update([
                    'current_balance' => (float)$dealerHead->current_balance + $totalCut
                ]);

                FeedSaleCommissionAdjustment::create([
                    'feed_order_id'  => $feedOrder->id,
                    'sale_return_id' => $salesReturn->id,
                    'company_id'     => $companyId,
                    'dealer_id'      => (int)$feedOrder->dealerId,
                    'voucher_no'     => $voucherNo,
                    'voucher_date'   => $voucherDate,
                    'adjust_amount'  => $totalCut,
                    'posted_by'      => auth()->id(),
                    'posted_at'      => now(),
                ]);
            });

        } catch (QueryException $qe) {
            // postgres unique violation => already adjusted
            if (($qe->getCode() ?? '') === '23505') {
                return [
                    'adjusted' => false,
                    'skipped'  => true,
                    'reason'   => 'Commission already adjusted (unique constraint).',
                ];
            }
            throw $qe;
        }

        return [
            'adjusted'  => true,
            'skipped'   => false,
            'message'   => 'Return cashback commission adjusted successfully.',
            'cut_amount'=> $totalCut,
            'lines'     => $cutLines,
            'remaining_before' => $remaining,
        ];
    }
}
