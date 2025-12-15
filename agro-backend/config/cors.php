<?php

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],
    
    'allowed_methods' => ['*'],
    
    'allowed_origins' => [
        'http://localhost:3000',
        'http://localhost:8081',
        'http://192.168.254.101:8000',
        'http://127.0.0.1:8081',
        'http://192.168.254.129:3000',  // Add this - your React app on LAN
        'https://palevioletred-fish-810230.hostingersite.com',
        'http://palevioletred-fish-810230.hostingersite.com',
        'https://lightgreen-mallard-904610.hostingersite.com',
        'http://lightgreen-mallard-904610.hostingersite.com',
    ],
    
    'allowed_origins_patterns' => [],
    
    'allowed_headers' => ['*'],
    
    'exposed_headers' => [],
    
    'max_age' => 0,
    
    'supports_credentials' => true,
];