<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SalesTargetPlan extends Model
{
    protected $table = 'sales_target_plans';

    protected $fillable = [
        'company_id',
        'target_code',
        'target_name',
        'period_type',
        'year',
        'month',
        'from_date',
        'to_date',
        'status',
        'created_by',
        'approved_by',
        'approved_at',
        'remarks',
    ];

    protected $casts = [
        'company_id' => 'integer',
        'year' => 'integer',
        'month' => 'integer',
        'from_date' => 'date:Y-m-d',
        'to_date' => 'date:Y-m-d',
        'created_by' => 'integer',
        'approved_by' => 'integer',
        'approved_at' => 'datetime',
    ];

    protected static function booted(): void
    {
        static::created(function (SalesTargetPlan $plan): void {
            if (blank($plan->target_code)) {
                $plan->target_code = sprintf(
                    'EST%s%04d',
                    $plan->created_at?->format('y') ?? now()->format('y'),
                    $plan->id
                );

                $plan->saveQuietly();
            }
        });
    }

    public function lines(): HasMany
    {
        return $this->hasMany(
            SalesTargetLine::class,
            'sales_target_plan_id',
            'id'
        );
    }

    public function zoneLines(): HasMany
    {
        return $this->hasMany(
            SalesTargetLine::class,
            'sales_target_plan_id',
            'id'
        )
            ->where('target_level', 'zone')
            ->whereNull('parent_line_id')
            ->orderBy('sort_order')
            ->orderBy('id');
    }
}
