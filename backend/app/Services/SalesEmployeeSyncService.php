<?php
namespace App\Services;

use Illuminate\Support\Facades\Http;
use App\Models\SalesEmployeeFlat;

class SalesEmployeeSyncService
{
    public function sync()
    {
        $apiUrl = rtrim((string) config('hrm.base_url'), '/') . '/api/get-sales-employee-list';
        $response = Http::timeout(60)->get($apiUrl);

        if (!$response->ok()) {
            return [
                'status' => false,
                'message' => 'API অনুরোধ ব্যর্থ হয়েছে'
            ];
        }

        $employees = $response->json('data', []);

        $newCount = 0;
        $updatedCount = 0;
        $skippedCount = 0;

        foreach ($employees as $item) {
            $employeeId = $item['employeeId'] ?? null;

            if (!$employeeId) {
                $skippedCount++;
                continue;
            }

            // শুধু employeeId দিয়ে existing record খুঁজবে
            $record = SalesEmployeeFlat::where('employeeId', $employeeId)->first();

            $data = [
                'employeeName'    => $item['employeeName'] ?? null,
                'phone_number'    => $item['employeephone'] ?? null,
                // 'officeNumber'    => $item['officeNumber'] ?? null,
                'companyName'     => $item['companyName'] ?? null,
                // 'sectorId'        => $item['sectorId'] ?? null,
                'sectorName'      => $item['sectorName'] ?? null,
                'departmentName'  => $item['departmentName'] ?? null,
                'designationName' => $item['designationName'] ?? null,
                'status'          => $item['status'] ?? null,
                'sGross'          => $item['sGross'] ?? 0,
                'jDate'           => $item['jDate'] ?? null,
                'tLeave'          => $item['tLeave'] ?? 0,
            ];

            if (!$record) {
                // employeeId না থাকলে নতুন insert
                SalesEmployeeFlat::create(array_merge([
                    'employeeId' => $employeeId,
                ], $data));

                $newCount++;
            } else {
                // employeeId same হলে insert না, শুধু changed data update
                $changed = false;

                foreach ($data as $key => $value) {
                    if ((string) $record->{$key} !== (string) $value) {
                        $record->{$key} = $value;
                        $changed = true;
                    }
                }

                if ($changed) {
                    $record->save();
                    $updatedCount++;
                }
            }
        }

        return [
            'status'  => true,
            'new'     => $newCount,
            'updated' => $updatedCount,
            'skipped' => $skippedCount,
            'message' => "সিঙ্ক সম্পন্ন হয়েছে। নতুন: {$newCount}, আপডেট: {$updatedCount}, স্কিপ: {$skippedCount}"
        ];
    }
    // public function sync()
    // {
    //     $apiUrl = rtrim((string) config('hrm.base_url'), '/') . '/api/get-sales-employee-list';
    //     $response = Http::get($apiUrl);

    //     if (!$response->ok()) {
    //         return ['status' => false, 'message' => 'API অনুরোধ ব্যর্থ হয়েছে'];
    //     }

    //     $employees = $response->json('data');
    //     $newCount = 0;
    //     $updatedCount = 0;

    //     foreach ($employees as $item) {
    //         $record = SalesEmployeeFlat::where('employeeName', $item['employeeName'])
    //             ->where('companyName', $item['companyName'])
    //             ->whereDate('jDate', $item['jDate'])
    //             ->first();

    //         $data = [
    //             'phone_number'     => $item['employeephone'] ?? null,
    //             'sectorName'       => $item['sectorName'],
    //             'departmentName'   => $item['departmentName'],
    //             'designationName'  => $item['designationName'],
    //             'status'           => $item['status'],
    //             'sGross'           => $item['sGross'],
    //             'tLeave'           => $item['tLeave'],
    //         ];

    //         if (!$record) {
    //             // নতুন রেকর্ড ইনসার্ট
    //             SalesEmployeeFlat::create(array_merge([
    //                 'employeeId' => $item['employeeId'],

    //                 'employeeName' => $item['employeeName'],
    //                 'companyName'  => $item['companyName'],
    //                 'jDate'        => $item['jDate'],
    //             ], $data));
    //             $newCount++;
    //         } else {
    //             // বিদ্যমান রেকর্ড আপডেট যদি কিছু পরিবর্তন হয়
    //             $changed = false;
    //             foreach ($data as $key => $value) {
    //                 if ($record->{$key} != $value) {
    //                     $record->{$key} = $value;
    //                     $changed = true;
    //                 }
    //             }
    //             if ($changed) {
    //                 $record->save();
    //                 $updatedCount++;
    //             }
    //         }
    //     }

    //     return [
    //         'status' => true,
    //         'new' => $newCount,
    //         'updated' => $updatedCount,
    //         'message' => "সিঙ্ক সম্পন্ন হয়েছে। নতুন: {$newCount}, আপডেট হয়েছে: {$updatedCount}"
    //     ];
    // }
}
