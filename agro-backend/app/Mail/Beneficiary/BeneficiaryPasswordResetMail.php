<?php

namespace App\Mail\Beneficiary;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Queue\SerializesModels;
use App\Models\User;

class BeneficiaryPasswordResetMail extends Mailable
{
    use Queueable, SerializesModels;

    public $beneficiary;
    public $token;
    public $resetUrl;
    public $expirationTime;

    /**
     * Create a new message instance.
     */
    public function __construct(User $beneficiary, string $token)
    {
        $this->beneficiary = $beneficiary;
        $this->token = $token;
        $this->expirationTime = config('auth.passwords.users.expire', 60); // minutes

        // Generate reset URL - use frontend_url config which falls back properly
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
                \Log::info('[BeneficiaryPasswordResetMail] Using default production frontend URL. Please set APP_FRONTEND_URL or FRONTEND_URL in .env for better control.');
            } elseif ($frontendUrl === 'http://localhost' && app()->environment('production')) {
                // If somehow still localhost in production, use default
                $frontendUrl = $defaultProductionUrl;
                \Log::warning('[BeneficiaryPasswordResetMail] Frontend URL was localhost in production! Using default production URL. Please set APP_FRONTEND_URL or FRONTEND_URL in .env');
            }
        }
        
        $this->resetUrl = rtrim($frontendUrl, '/') . '/beneficiary-password-reset?' . http_build_query([
            'token' => $token,
            'email' => $beneficiary->email,
        ]);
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
            subject: 'Reset Your AgroConnect Beneficiary Password',
            tags: ['password-reset', 'beneficiary'],
            metadata: [
                'beneficiary_id' => $this->beneficiary->id,
                'reset_type' => 'beneficiary_password_reset'
            ]
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.beneficiary.password-reset',
            with: [
                'beneficiaryName' => $this->getBeneficiaryFullName(),
                'resetUrl' => $this->resetUrl,
                'token' => $this->token,
                'email' => $this->beneficiary->email,
                'expirationTime' => $this->expirationTime,
                'expirationHours' => round($this->expirationTime / 60, 1),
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

        return implode(' ', $parts) ?: $this->beneficiary->username ?: 'User';
    }

    /**
     * Get the attachments for the message.
     */
    public function attachments(): array
    {
        return [];
    }
}
