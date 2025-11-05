<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\ServiceEvent;
use Carbon\Carbon;

class AutoScheduleServiceEvents extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'services:auto-schedule';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Automatically schedule service events that have reached their service date';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $today = Carbon::today();
        
        // Find all pending events where service_date is today or in the past
        $eventsToSchedule = ServiceEvent::where('status', 'pending')
            ->whereDate('service_date', '<=', $today)
            ->get();

        if ($eventsToSchedule->isEmpty()) {
            $this->info('No events need to be scheduled today.');
            return 0;
        }

        $scheduledCount = 0;
        $errors = [];

        $this->info("Found {$eventsToSchedule->count()} events to schedule...");

        foreach ($eventsToSchedule as $event) {
            try {
                $event->update(['status' => 'scheduled']);
                $scheduledCount++;
                
                $this->line("✓ Scheduled event ID {$event->id} ({$event->catalog->name} - {$event->barangay})");
            } catch (\Exception $e) {
                $errors[] = "Failed to schedule event ID {$event->id}: " . $e->getMessage();
                $this->error("✗ Failed to schedule event ID {$event->id}: " . $e->getMessage());
            }
        }

        $this->info("Auto-scheduling completed. {$scheduledCount} events scheduled.");

        if (!empty($errors)) {
            $this->error("Errors encountered:");
            foreach ($errors as $error) {
                $this->error("  - {$error}");
            }
            return 1;
        }

        return 0;
    }
}
