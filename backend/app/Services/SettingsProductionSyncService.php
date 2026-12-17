<?php
namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Http\Client\ConnectionException;
use App\Models\SettingProduction;
use Illuminate\Support\Facades\Log;

class SettingsProductionSyncService
{
    // public function sync($hatchery = null, $hatchDate = null, $settingID = null, $settingDate = null)
    // {
    //     $params = array_filter([
    //         'hatchery'    => $hatchery,
    //         'hatchDate'   => $hatchDate,
    //         'settingID'   => $settingID,
    //         'settingDate' => $settingDate,
    //     ], fn($v) => !is_null($v) && $v !== '');

    //     //  todays settingDate
    //     if (empty($params)) {
    //         $params['settingDate'] = now()->toDateString();
    //     }

    //     try {
    //         $client = Http::baseUrl('http://43.224.116.185:2186')
    //             ->acceptJson()
    //             ->connectTimeout(10)
    //             ->timeout(120)
    //             ->retry(3, 1500, fn($e) => $e instanceof ConnectionException);

    //         $response = $client->get('/sale/flock/eggSettingFinalApi.php', $params);

    //         if (!$response->successful()) {
    //             Log::warning('Sync API non-200', ['status' => $response->status(), 'body' => $response->body()]);
    //             return ['status' => false, 'new' => 0, 'updated' => 0, 'message' => 'API অনুরোধ ব্যর্থ হয়েছে'];
    //         }

    //         $payload  = $response->json();
    //         $settings = $payload['data'] ?? $payload ?? [];
    //         if (!is_array($settings)) $settings = [];

    //     } catch (\Throwable $e) {
    //         Log::error('Sync API failed', ['error' => $e->getMessage()]);
    //         return ['status' => false, 'new' => 0, 'updated' => 0, 'message' => 'API কল টাইমআউট/ব্যর্থ হয়েছে'];
    //     }

    //     $newCount = 0;
    //     $updatedCount = 0;

    //     foreach ($settings as $item) {
    //         $record = SettingProduction::where('settingID', $item['settingID'] ?? null)
    //             ->whereDate('settingDate', $item['settingDate'] ?? null)
    //             ->first();

    //         $data = [
    //             'settingID'        => $item['settingID']        ?? null,
    //             'settingDate'      => $item['settingDate']      ?? null,
    //             'settingTime'      => $item['settingTime']      ?? null,
    //             'flockNo'          => $item['flockNo']          ?? null,
    //             'hatchNo'          => $item['hatchNo']          ?? null,
    //             'eggWeight'        => $item['eggWeight']        ?? null,
    //             'breed'            => $item['breed']            ?? null,
    //             'transferDate'     => $item['transferDate']     ?? null,
    //             'hatchDate'        => $item['hatchDate']        ?? null,
    //             'totalCandelling'  => $item['totalCandelling']  ?? null,
    //             'transferBrusting' => $item['transferBrusting'] ?? null,
    //             'GradeA'           => $item['GradeA']           ?? null,
    //             'GradeB'           => $item['GradeB']           ?? null,
    //             'GradeC'           => $item['GradeC']           ?? null,
    //             'earlyMortality'   => $item['earlyMortality']   ?? null,
    //             'lateMortality'    => $item['lateMortality']    ?? null,
    //             'pipLose'          => $item['pipLose']          ?? null,
    //             'hatchBrusting'    => $item['hatchBrusting']    ?? null,
    //             'chicksWeight'     => $item['chicksWeight']     ?? null,
    //             'completed'        => $item['completed']        ?? null,
    //             'chicksType'       => $item['chicksType']       ?? null,
    //             'chicksColor'      => $item['chicksColor']      ?? null,
    //             'cockChicksA'      => $item['cockChicksA']      ?? null,
    //             'cockChicksB'      => $item['cockChicksB']      ?? null,
    //             'hatchery'         => $item['hatchery']         ?? null,
    //             'setterNo'         => $item['setterNo']         ?? null,
    //             'setterColor'      => $item['setterColor']      ?? null,
    //             'totalTray'        => $item['totalTray']        ?? null,
    //             'totalEgg'         => $item['totalEgg']         ?? null,
    //             'note'             => $item['note']             ?? null,
    //             'settingNote'      => $item['settingNote']      ?? null,
    //             'status'           => $item['status']           ?? null,
    //         ];

    //         if (!$record) {
    //             SettingProduction::create($data);
    //             $newCount++;
    //         } else {
    //             $changed = false;
    //             foreach ($data as $k => $v) {
    //                 if ($record->{$k} != $v) {
    //                     $record->{$k} = $v;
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
    //         'status'  => true,
    //         'new'     => $newCount,
    //         'updated' => $updatedCount,
    //         'message' => "সিঙ্ক সম্পন্ন: নতুন={$newCount}, আপডেট={$updatedCount}",
    //     ];
    // }


    public function sync($hatchery = null, $hatchDate = null, $settingID = null, $settingDate = null)
    {
        $baseUrl = "http://43.224.116.185:2186/sale/flock/eggSettingFinalApi.php";

        // যদি কোনো ফিল্টার না থাকে, সরাসরি base URL = সব ডেটা
        // ফিল্টার থাকলে শুধু সেগুলোকেই query string এ দাও
        $filters = array_filter([
            'hatchery'   => $hatchery,
            'hatchDate'  => $hatchDate,
            'settingID'  => $settingID,
            'settingDate'=> $settingDate,
        ], fn($v) => $v !== null && $v !== '');

        $url = $baseUrl . ( $filters ? ('?' . http_build_query($filters)) : '' );

        // একটু বড় timeout + retry (batch ছাড়াই one-shot)
        $resp = Http::timeout(300)->connectTimeout(15)->retry(1, 2000)->get($url);

        if (!$resp->ok()) {
            return ['status' => false, 'new' => 0, 'updated' => 0, 'message' => 'Remote API failed'];
        }

        $rows = $resp->json('data') ?? $resp->json() ?? [];
        if (!is_array($rows)) $rows = [];

        $new = 0; $updated = 0;

        foreach ($rows as $item) {
            $keySettingID  = $item['settingID']   ?? null;
            $keySettingDate= $item['settingDate'] ?? null;
            if (!$keySettingID || !$keySettingDate) continue;

            $data = [
                'settingTime'      => $item['settingTime']      ?? null,
                'flockNo'          => $item['flockNo']          ?? null,
                'hatchNo'          => $item['hatchNo']          ?? null,
                'eggWeight'        => $item['eggWeight']        ?? null,
                'breed'            => $item['breed']            ?? null,
                'transferDate'     => $item['transferDate']     ?? null,
                'hatchDate'        => $item['hatchDate']        ?? null,
                'totalCandelling'  => $item['totalCandelling']  ?? null,
                'transferBrusting' => $item['transferBrusting'] ?? null,
                'GradeA'           => $item['GradeA']           ?? null,
                'GradeB'           => $item['GradeB']           ?? null,
                'GradeC'           => $item['GradeC']           ?? null,
                'earlyMortality'   => $item['earlyMortality']   ?? null,
                'lateMortality'    => $item['lateMortality']    ?? null,
                'pipLose'          => $item['pipLose']          ?? null,
                'hatchBrusting'    => $item['hatchBrusting']    ?? null,
                'chicksWeight'     => $item['chicksWeight']     ?? null,
                'completed'        => $item['completed']        ?? null,
                'chicksType'       => $item['chicksType']       ?? null,
                'chicksColor'      => $item['chicksColor']      ?? null,
                'cockChicksA'      => $item['cockChicksA']      ?? null,
                'cockChicksB'      => $item['cockChicksB']      ?? null,
                'hatchery'         => $item['hatchery']         ?? null,
                'setterNo'         => $item['setterNo']         ?? null,
                'setterColor'      => $item['setterColor']      ?? null,
                'totalTray'        => $item['totalTray']        ?? null,
                'totalEgg'         => $item['totalEgg']         ?? null,
                'note'             => $item['note']             ?? null,
                'settingNote'      => $item['settingNote']      ?? null,
                'status'           => $item['status']           ?? null,
            ];

            // keys: settingID + settingDate
            $existed = SettingProduction::where('settingID', $keySettingID)
                ->whereDate('settingDate', $keySettingDate)
                ->exists();

            SettingProduction::updateOrCreate(
                ['settingID' => $keySettingID, 'settingDate' => $keySettingDate],
                $data
            );

            $existed ? $updated++ : $new++;
        }

        return [
            'status'  => true,
            'new'     => $new,
            'updated' => $updated,
            'message' => "Sync completed. New: {$new}, Updated: {$updated}",
        ];
    }
}
