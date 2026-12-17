<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SalesEmployeeFlat extends Model
{
    protected $table = 'sales_employees_flat';

    protected $fillable = [
        'employeeId',
        'employeeName',
        'phone_number',
        'officeNumber',
        'companyName',
        'sectorName',
        'departmentName',
        'designationName',
        'status',
        'sGross',
        'jDate',
        'tLeave',
        'zoneId',
    ];

    protected $casts = [
        'employeeId' => 'integer',
        'zoneId'     => 'integer',
        'sGross'     => 'decimal:2',
        'jDate'      => 'date:Y-m-d',
        'tLeave'     => 'integer',
    ];

    public function zone()
    {
        return $this->belongsTo(Zone::class, 'zoneId', 'id');
    }

    public function zones()
    {
        return $this->belongsToMany(Zone::class);
    }
}
