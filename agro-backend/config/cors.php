<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | Here you may configure CORS settings for your Laravel application.
    | This will allow your frontend applications to make requests to your API.
    |
    */

    // API paths that need CORS
    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    // Allow all HTTP methods
    'allowed_methods' => ['*'],

    // Allowed origins (frontend URLs that can access your API)
    'allowed_origins' => [
        'http://localhost:3000',        // React/Vue development
        'http://localhost:8081',        // Expo web development
        'http://192.168.254.101:8000',  // Local network access
        'http://127.0.0.1:8081',        // Alternative localhost
    ],

    // Allowed origin patterns (regex patterns)
    'allowed_origins_patterns' => [],

    // Allow all headers
    'allowed_headers' => ['*'],

    // Exposed headers that browsers can access
    'exposed_headers' => [],

    // Maximum age of preflight cache (in seconds)
    'max_age' => 0,

    // Set to true if frontend sends cookies or credentials
    'supports_credentials' => true,

];