<?php

declare(strict_types=1);

namespace App\Modules\FinancialReporting;

use Illuminate\Support\ServiceProvider;

class FinancialReportingServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        $this->loadMigrationsFrom(__DIR__.'/Database/Migrations');
        $this->loadRoutesFrom(__DIR__.'/Routes/api.php');
        $this->loadViewsFrom(__DIR__.'/Resources/views', 'financial-reporting');
    }
}
