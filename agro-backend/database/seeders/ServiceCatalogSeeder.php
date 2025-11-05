<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\ServiceCatalog;
use App\Models\Sector;

class ServiceCatalogSeeder extends Seeder
{
    public function run(): void
    {
        // Get or create sectors
        $livestock = Sector::firstOrCreate(['sector_name' => 'Livestock'], ['status' => 'active']);
        $rice = Sector::firstOrCreate(['sector_name' => 'Rice'], ['status' => 'active']);
        $corn = Sector::firstOrCreate(['sector_name' => 'Corn'], ['status' => 'active']);
        $fisheries = Sector::firstOrCreate(['sector_name' => 'Fisheries'], ['status' => 'active']);
        $hvc = Sector::firstOrCreate(['sector_name' => 'High-Value Crops'], ['status' => 'active']);
        $general = Sector::firstOrCreate(['sector_name' => 'General'], ['status' => 'active']);

        $services = [
            // LIVESTOCK SECTOR
            ['name' => 'Vaccination - Foot & Mouth Disease', 'sector_id' => $livestock->id, 'unit' => 'head', 'description' => 'Foot and mouth disease vaccination for livestock'],
            ['name' => 'Vaccination - Hemorrhagic Septicemia', 'sector_id' => $livestock->id, 'unit' => 'head', 'description' => 'Hemorrhagic septicemia vaccination'],
            ['name' => 'Vaccination - Rabies', 'sector_id' => $livestock->id, 'unit' => 'head', 'description' => 'Rabies vaccination for animals'],
            ['name' => 'Deworming', 'sector_id' => $livestock->id, 'unit' => 'head', 'description' => 'Deworming treatment for livestock'],
            ['name' => 'Health Checkup', 'sector_id' => $livestock->id, 'unit' => 'head', 'description' => 'General health checkup for animals'],
            ['name' => 'Artificial Insemination', 'sector_id' => $livestock->id, 'unit' => 'service', 'description' => 'Artificial insemination service'],
            
            // RICE SECTOR
            ['name' => 'Land Preparation Service', 'sector_id' => $rice->id, 'unit' => 'hectare', 'description' => 'Land preparation for rice farming'],
            ['name' => 'Soil Testing', 'sector_id' => $rice->id, 'unit' => 'sample', 'description' => 'Soil analysis and testing'],
            ['name' => 'Pesticide Application', 'sector_id' => $rice->id, 'unit' => 'application', 'description' => 'Pesticide application service'],
            ['name' => 'Fertilizer Application', 'sector_id' => $rice->id, 'unit' => 'application', 'description' => 'Fertilizer application service'],
            ['name' => 'Mechanical Harvesting', 'sector_id' => $rice->id, 'unit' => 'hectare', 'description' => 'Mechanical rice harvesting'],
            
            // CORN SECTOR
            ['name' => 'Soil Analysis', 'sector_id' => $corn->id, 'unit' => 'sample', 'description' => 'Soil analysis for corn farming'],
            ['name' => 'Herbicide Application', 'sector_id' => $corn->id, 'unit' => 'application', 'description' => 'Herbicide application service'],
            ['name' => 'Mechanical Planting', 'sector_id' => $corn->id, 'unit' => 'hectare', 'description' => 'Mechanical corn planting'],
            ['name' => 'Corn Shelling Service', 'sector_id' => $corn->id, 'unit' => 'kilogram', 'description' => 'Corn shelling service'],
            
            // FISHERIES SECTOR
            ['name' => 'Water Quality Testing', 'sector_id' => $fisheries->id, 'unit' => 'sample', 'description' => 'Water quality testing for fish ponds'],
            ['name' => 'Pond Preparation', 'sector_id' => $fisheries->id, 'unit' => 'pond', 'description' => 'Fish pond preparation service'],
            ['name' => 'Fingerling Distribution', 'sector_id' => $fisheries->id, 'unit' => 'piece', 'description' => 'Fingerling distribution to farmers'],
            ['name' => 'Fish Health Diagnosis', 'sector_id' => $fisheries->id, 'unit' => 'visit', 'description' => 'Fish health diagnosis and treatment'],
            
            // HIGH-VALUE CROPS
            ['name' => 'Pest & Disease Diagnosis', 'sector_id' => $hvc->id, 'unit' => 'visit', 'description' => 'Pest and disease diagnosis for high-value crops'],
            ['name' => 'Field Advisory Visit', 'sector_id' => $hvc->id, 'unit' => 'visit', 'description' => 'Field advisory and consultation'],
            ['name' => 'Greenhouse Setup Assistance', 'sector_id' => $hvc->id, 'unit' => 'structure', 'description' => 'Greenhouse setup assistance'],
            
            // GENERAL SERVICES
            ['name' => 'Technical Training Session', 'sector_id' => $general->id, 'unit' => 'session', 'description' => 'Technical training for farmers'],
            ['name' => 'Farm Business Planning Workshop', 'sector_id' => $general->id, 'unit' => 'session', 'description' => 'Farm business planning workshop'],
            ['name' => 'Farm Visit Consultation', 'sector_id' => $general->id, 'unit' => 'visit', 'description' => 'Farm visit and consultation'],
        ];

        foreach ($services as $service) {
            ServiceCatalog::firstOrCreate(
                ['name' => $service['name']],
                array_merge($service, ['is_active' => true])
            );
        }
    }
}