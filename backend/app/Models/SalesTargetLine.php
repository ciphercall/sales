<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SalesTargetLine extends Model
{
    protected $table = 'sales_target_lines';

    protected $fillable = [
        'sales_target_plan_id',
        'kpi_type',
        'target_level',
        'zone_id',
        'territory_id',
        'employee_id',
        'category_id',
        'sub_category_id',
        'product_id',
        'customer_id',
        'unit_id',
        'target_qty',
        'target_bag_qty',
        'target_weight_kg',
        'target_amount',
        'parent_line_id',
        'is_summary',
        'weight_percent',
        'sort_order',
        'remarks',
    ];

    protected $casts = [
        'sales_target_plan_id' => 'integer',
        'zone_id' => 'integer',
        'territory_id' => 'integer',
        'employee_id' => 'integer',
        'category_id' => 'integer',
        'sub_category_id' => 'integer',
        'product_id' => 'integer',
        'customer_id' => 'integer',
        'unit_id' => 'integer',
        'parent_line_id' => 'integer',

        'target_qty' => 'decimal:4',
        'target_bag_qty' => 'decimal:4',
        'target_weight_kg' => 'decimal:4',
        'target_amount' => 'decimal:2',
        'weight_percent' => 'decimal:2',

        'is_summary' => 'boolean',
        'sort_order' => 'integer',
    ];

    public function plan(): BelongsTo
    {
        return $this->belongsTo(
            SalesTargetPlan::class,
            'sales_target_plan_id',
            'id'
        );
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(
            SalesTargetLine::class,
            'parent_line_id',
            'id'
        );
    }

    public function children(): HasMany
    {
        return $this->hasMany(
            SalesTargetLine::class,
            'parent_line_id',
            'id'
        )
            ->orderBy('sort_order')
            ->orderBy('id');
    }

    public function employeeLines(): HasMany
    {
        return $this->children()
            ->where('target_level', 'employee');
    }

    public function productLines(): HasMany
    {
        return $this->children()
            ->where('target_level', 'product');
    }
}