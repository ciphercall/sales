<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Driver extends Model
{
    use HasFactory,SoftDeletes;

    protected $guarded = ['id'];

    protected $fillable = [
        'name', 'phone', 'isOurEmployee', 'employeeId', 'licenseNo',
        'licenseIssueDate', 'licenseExpiryDate', 'address',
        'bloodGroup', 'remarks', 'status'
    ];
}
