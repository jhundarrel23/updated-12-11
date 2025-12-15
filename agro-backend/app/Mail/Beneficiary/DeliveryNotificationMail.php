<?php

namespace App\Mail\Beneficiary;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Queue\SerializesModels;
use App\Models\User;
use App\Models\SubsidyProgram;
use App\Models\ProgramBeneficiaryItem;

class DeliveryNotificationMail extends Mailable
{
    use Queueable, SerializesModels;

    public $beneficiary;
    public $program;
    public $items;
    public $loginUrl;
    public $coordinatorName;

    /**
     * Create a new message instance.
     */
    public function __construct(User $beneficiary, SubsidyProgram $program, $items, $coordinatorName = null)
    {
        $this->beneficiary = $beneficiary;
        $this->program = $program;
        $this->items = $items;
        $this->coordinatorName = $coordinatorName;
        
        // Generate login URL - use frontend_url config which falls back properly
        $frontendUrl = config('app.frontend_url');
        
        // Default production URL if not set in config/env
        $defaultProductionUrl = 'https://palevioletred-fish-810230.hostingersite.com';
        
        // Validate that we're not using localhost in production
        if (empty($frontendUrl) || $frontendUrl === 'http://localhost' || $frontendUrl === config('app.url')) {
            // If frontend_url is not set or is localhost, try to get from environment
            $frontendUrl = env('APP_FRONTEND_URL') ?: env('FRONTEND_URL');
            
            // If still not set and in production, use default production URL
            if (empty($frontendUrl) && app()->environment('production')) {
                $frontendUrl = $defaultProductionUrl;
                \Log::info('[DeliveryNotificationMail] Using default production frontend URL. Please set APP_FRONTEND_URL or FRONTEND_URL in .env for better control.');
            } elseif ($frontendUrl === 'http://localhost' && app()->environment('production')) {
                // If somehow still localhost in production, use default
                $frontendUrl = $defaultProductionUrl;
                \Log::warning('[DeliveryNotificationMail] Frontend URL was localhost in production! Using default production URL. Please set APP_FRONTEND_URL or FRONTEND_URL in .env');
            }
        }
        
        $this->loginUrl = rtrim($frontendUrl, '/') . '/beneficiary-login';
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            from: new Address(
                config('mail.from.address'),
                config('mail.from.name')
            ),
            subject: 'Delivery Notification - Your Items Are On The Way',
            tags: ['delivery', 'beneficiary', 'notification'],
            metadata: [
                'beneficiary_id' => $this->beneficiary->id,
                'program_id' => $this->program->id,
                'notification_type' => 'delivery_started'
            ]
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.beneficiary.delivery-notification',
            with: [
                'beneficiaryName' => $this->getBeneficiaryFullName(),
                'programTitle' => $this->program->title,
                'programBarangay' => $this->program->barangay,
                'items' => $this->items,
                'itemsCount' => count($this->items),
                'loginUrl' => $this->loginUrl,
                'coordinatorName' => $this->coordinatorName,
                'supportEmail' => config('mail.support_email', config('mail.from.address')),
                'appName' => config('app.name', 'AgroConnect'),
            ]
        );
    }

    /**
     * Get the beneficiary's full name safely.
     */
    private function getBeneficiaryFullName(): string
    {
        $parts = array_filter([
            $this->beneficiary->fname,
            $this->beneficiary->mname,
            $this->beneficiary->lname,
            $this->beneficiary->extension_name,
        ]);

        return implode(' ', $parts) ?: $this->beneficiary->username ?: 'Beneficiary';
    }

    /**
     * Get the attachments for the message.
     */
    public function attachments(): array
    {
        return [];
    }
}

