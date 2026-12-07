<?php

use App\Models\StockReservation;
use App\Services\InventoryService;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('inventory:release-expired-reservations', function (InventoryService $inventoryService) {
    $expired = StockReservation::where('status', 'active')
        ->where('expires_at', '<', now())
        ->get();

    $count = 0;
    foreach ($expired as $res) {
        $inventoryService->releaseReservation($res, 'Reservation auto-expired by background scheduler');
        $count++;
    }

    $this->info("Released {$count} expired stock reservations back to available stock.");
})->purpose('Release expired stock reservations back to available sellable inventory');

Schedule::command('inventory:release-expired-reservations')->everyMinute();

