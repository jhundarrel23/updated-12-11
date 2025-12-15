<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class CoordinatorAccountCreatedMail extends Mailable
{
    use Queueable, SerializesModels;

    public $coordinator;
    public $password;
    public $loginUrl;

    /**
     * Create a new message instance.
     */
    public function __construct($coordinator, $password)
    {
        $this->coordinator = $coordinator;
        $this->password = $password;
        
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
                \Log::info('[CoordinatorAccountCreatedMail] Using default production frontend URL. Please set APP_FRONTEND_URL or FRONTEND_URL in .env for better control.');
            } elseif ($frontendUrl === 'http://localhost' && app()->environment('production')) {
                // If somehow still localhost in production, use default
                $frontendUrl = $defaultProductionUrl;
                \Log::warning('[CoordinatorAccountCreatedMail] Frontend URL was localhost in production! Using default production URL. Please set APP_FRONTEND_URL or FRONTEND_URL in .env');
            }
        }
        
        $this->loginUrl = rtrim($frontendUrl, '/') . '/coordinator-login';
    }

    /**
     * Build the message.
     */
    public function build()
    {
        return $this->subject('Your Coordinator Account Details')
                    ->view('emails.coordinator_account_created')
                    ->with([
                        'name' => $this->coordinator->fname . ' ' . $this->coordinator->lname,
                        'username' => $this->coordinator->username,
                        'email' => $this->coordinator->email,
                        'password' => $this->password,
                        'loginUrl' => $this->loginUrl,
                    ]);
    }
}
