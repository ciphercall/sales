<?php

namespace App\Services\Feed;

use App\Models\AccountLedgerName;
use App\Models\Commission;
use App\Models\CommissionProduct;
use App\Models\FeedSaleCommissionPosting;
use App\Models\Product;
use App\Services\AccountsDebitService;
use App\Services\AccountsCreditService;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;

class FeedSaleCommissionService
{
    /**
     * ⚠️ আপনার DB অনুযায়ী mapping ঠিক করুন (আপনার JSON এ commissionType=1 => Individual)
     */
    private const TYPE_INDIVIDUAL = 1; // Dealer wise
    private const TYPE_ZONE       = 2; // Zone wise
    private const TYPE_COMMON     = 3; // Common

    public function __construct(
        private readonly AccountsDebitService  $accountDebit,
        private readonly AccountsCreditService $accountCredit,
    ) {}

    /**
     * ✅ Approved Sale হলে cashback commission post
     * ✅ commission না থাকলে => NO posting row, NO accounts entry
     */
    public function postForApprovedSale($feedOrder, $dealerHead): array
    {
        $feedOrder->loadMissing(['feedDetails.product', 'dealer']);

        // ✅ dealerHead must exist (না হলে skip)
        if (!$dealerHead) {
            return [
                'posted'  => false,
                'skipped' => true,
                'reason'  => 'Dealer ledger head not found. Skipped commission.',
            ];
        }

        // ✅ already posted? (fast)
        if (FeedSaleCommissionPosting::where('feed_order_id', $feedOrder->id)->exists()) {
            return [
                'posted'  => false,
                'skipped' => true,
                'reason'  => 'Already posted for this sale.',
            ];
        }

        $companyId   = (int)($feedOrder->companyId ?? 2);
        $invoiceDate = $feedOrder->invoiceDate ?? null;

        if (!$invoiceDate) {
            return [
                'posted'  => false,
                'skipped' => true,
                'reason'  => 'InvoiceDate missing. Skipped commission.',
            ];
        }

        // ✅ only feed company
        if ($companyId !== 2) {
            return [
                'posted'  => false,
                'skipped' => true,
                'reason'  => 'Not Feed company. Skipped commission.',
            ];
        }

        // ✅ resolve commission (Dealer -> Zone -> Common)
        $commission = $this->resolveCommission($feedOrder);

        // ✅ requirement: commission না পেলে কিছুই হবে না
        if (!$commission) {
            return [
                'posted'  => false,
                'skipped' => true,
                'reason'  => 'No approved commission found for this dealer/zone/date. No posting & no accounts.',
            ];
        }

        // ✅ fetch commissionProducts for sale productIds
        $productIds = $feedOrder->feedDetails->pluck('productId')->filter()->unique()->values()->all();
        if (empty($productIds)) {
            return [
                'posted'  => false,
                'skipped' => true,
                'reason'  => 'No products found in sale details.',
            ];
        }

        $cpMap = CommissionProduct::where('commissionId', $commission->id)
            ->whereIn('productId', $productIds)
            ->get()
            ->keyBy('productId');

        $lines = [];
        $total = 0.0;

        foreach ($feedOrder->feedDetails as $d) {
            $productId = (int)($d->productId ?? 0);
            $qtyKg     = (float)($d->qty ?? 0);

            if ($productId <= 0 || $qtyKg <= 0) continue;

            $product = $d->product ?: Product::select('id','sizeOrWeight','shortName','name')->find($productId);
            $sizeOrWeight = (float)($product->sizeOrWeight ?? 0);
            if ($sizeOrWeight <= 0) continue;

            $bagQty = $qtyKg / $sizeOrWeight;

            $cp = $cpMap->get($productId);
            if (!$cp) continue;

            $cashbackPerBag = (float)($cp->incentiveCashBack ?? 0);
            if ($cashbackPerBag <= 0) continue;

            $amount = round($cashbackPerBag * $bagQty, 2);
            if ($amount <= 0) continue;

            $pname = $product->shortName ?? $product->name ?? ('Product#'.$productId);

            $lines[] = [
                'productId'      => $productId,
                'productName'    => $pname,
                'qtyKg'          => $qtyKg,
                'bagQty'         => round($bagQty, 4),
                'cashbackPerBag' => $cashbackPerBag,
                'amount'         => $amount,
            ];

            $total += $amount;
        }

        $total = round($total, 2);

        // ✅ requirement: cashback total না থাকলে কিছুই হবে না
        if ($total <= 0) {
            return [
                'posted'  => false,
                'skipped' => true,
                'reason'  => 'Commission found but no cashback for these products. No posting & no accounts.',
            ];
        }

        // ✅ find commission head
        $commissionHead = AccountLedgerName::where('company_id', $companyId)
            ->where('name', 'Feed Sale Commission')
            ->first() ?? AccountLedgerName::find(286);

        if (!$commissionHead) {
            throw new \Exception('Account head "Feed Sale Commission" not found.');
        }

        $voucherNo   = (string)($feedOrder->feedId ?? $feedOrder->id);
        $voucherDate = $invoiceDate;
        $voucherType = 'FeedSaleCommission';

        try {
            DB::transaction(function () use (
                $feedOrder,
                $dealerHead,
                $commissionHead,
                $companyId,
                $voucherNo,
                $voucherDate,
                $voucherType,
                $total,
                $commission,
                $lines
            ) {
                // race-safe recheck
                if (FeedSaleCommissionPosting::where('feed_order_id', $feedOrder->id)->exists()) {
                    return;
                }

                // ✅ lock balances rows (optional but safer)
                $lockedCommissionHead = AccountLedgerName::lockForUpdate()->find($commissionHead->id);
                $lockedDealerHead     = AccountLedgerName::lockForUpdate()->find($dealerHead->id);

                /**
                 * Sale Approved Commission Posting:
                 * ✅ Debit  : Feed Sale Commission (Expense +)
                 * ✅ Credit : Dealer ledger (Dealer benefit)
                 */
                $this->accountDebit->setDebitData(
                    chartOfHeadId: $lockedCommissionHead->id,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: $voucherType,
                    voucherDate: $voucherDate,
                    note: "\"{$feedOrder->id}-{$voucherNo}\" cashback commission debit",
                    debit: $total
                );

                $this->accountCredit->setCreditData(
                    chartOfHeadId: $lockedDealerHead->id,
                    companyId: $companyId,
                    voucherNo: $voucherNo,
                    voucherType: $voucherType,
                    voucherDate: $voucherDate,
                    note: "\"{$feedOrder->id}-{$voucherNo}\" cashback commission credit to dealer",
                    credit: $total
                );

                // balances (আপনার style)
                $lockedCommissionHead->update([
                    'current_balance' => (float)$lockedCommissionHead->current_balance + $total
                ]);

                $lockedDealerHead->update([
                    'current_balance' => (float)$lockedDealerHead->current_balance - $total
                ]);

                FeedSaleCommissionPosting::create([
                    'feed_order_id'  => $feedOrder->id,
                    'company_id'     => $companyId,
                    'dealer_id'      => (int)$feedOrder->dealerId,
                    'commission_id'  => $commission->id,
                    'voucher_no'     => $voucherNo,
                    'voucher_date'   => $voucherDate,
                    'total_cashback' => $total,
                    'lines'          => $lines, // snapshot
                    'posted_by'      => auth()->id(),
                    'posted_at'      => now(),
                ]);
            });

        } catch (QueryException $qe) {
            // Postgres unique violation => already posted
            if (($qe->getCode() ?? '') === '23505') {
                return [
                    'posted'  => false,
                    'skipped' => true,
                    'reason'  => 'Already posted (unique constraint).',
                ];
            }
            throw $qe;
        }

        return [
            'posted'         => true,
            'skipped'        => false,
            'message'        => 'Cashback commission posted successfully.',
            'commission_id'  => $commission->id,
            'total_cashback' => $total,
            'lines'          => $lines,
        ];
    }

    /**
     * ✅ Dealer -> Zone -> Common
     * ✅ UPDATED: category filter now supports NULL category commissions
     */
    private function resolveCommission($feedOrder): ?Commission
    {
        $companyId   = (int)($feedOrder->companyId ?? 2);
        $dealerId    = (int)($feedOrder->dealerId ?? 0);
        $invoiceDate = $feedOrder->invoiceDate;

        // order category (যদি থাকে)
        $orderCategoryId = (int)($feedOrder->saleCategoryId ?? $feedOrder->categoryId ?? 0);

        // order->zoneId না থাকলে dealer->zoneId
        $zoneId = (int)($feedOrder->zoneId ?? ($feedOrder->dealer->zoneId ?? 0));

        $base = Commission::query()
            ->where('companyId', $companyId)
            ->where('status', 'approved')
            ->whereDate('commissionDate', '<=', $invoiceDate);

        /**
         * ✅ IMPORTANT FIX:
         * orderCategoryId থাকলে:
         * (categoryId = orderCategoryId OR categoryId IS NULL)
         * কারণ আপনার commission record এ category null আছে।
         */
        if ($orderCategoryId > 0) {
            $base->where(function ($q) use ($orderCategoryId) {
                $q->where('categoryId', $orderCategoryId)
                  ->orWhereNull('categoryId');
            });
        }

        // 1) Dealer wise
        if ($dealerId > 0) {
            $dealerWise = (clone $base)
                ->where('commissionType', self::TYPE_INDIVIDUAL)
                ->where('dealerId', $dealerId)
                ->orderByDesc('commissionDate')
                ->first();

            if ($dealerWise) return $dealerWise;
        }

        // 2) Zone wise
        if ($zoneId > 0) {
            $zoneWise = (clone $base)
                ->where('commissionType', self::TYPE_ZONE)
                ->where('zoneId', $zoneId)
                ->orderByDesc('commissionDate')
                ->first();

            if ($zoneWise) return $zoneWise;
        }

        // 3) Common
        return (clone $base)
            ->where('commissionType', self::TYPE_COMMON)
            ->orderByDesc('commissionDate')
            ->first();
    }
}
