<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Delivery Notification - AgroConnect</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            background-color: #f4f4f4;
            margin: 0;
            padding: 20px;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            background-color: #ffffff;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
        }
        .header {
            background: linear-gradient(135deg, #22c55e, #16a34a);
            padding: 30px;
            border-radius: 8px 8px 0 0;
            text-align: center;
        }
        .header h1 {
            color: white;
            margin: 0;
            font-size: 24px;
        }
        .content {
            padding: 30px;
        }
        .content h2 {
            color: #333;
            margin-top: 0;
        }
        .content p {
            color: #666;
            line-height: 1.6;
            margin-bottom: 20px;
        }
        .info-box {
            background-color: #f8f9fa;
            padding: 20px;
            border-radius: 5px;
            margin: 20px 0;
            border-left: 4px solid #22c55e;
        }
        .info-box h3 {
            color: #333;
            margin-top: 0;
            font-size: 18px;
        }
        .items-list {
            background-color: #ffffff;
            border: 1px solid #e0e0e0;
            border-radius: 5px;
            padding: 15px;
            margin: 15px 0;
        }
        .item-row {
            padding: 10px 0;
            border-bottom: 1px solid #f0f0f0;
        }
        .item-row:last-child {
            border-bottom: none;
        }
        .item-name {
            font-weight: bold;
            color: #333;
            margin-bottom: 5px;
        }
        .item-details {
            color: #666;
            font-size: 14px;
        }
        .login-button {
            display: inline-block;
            background: linear-gradient(135deg, #22c55e, #16a34a);
            color: white;
            padding: 15px 30px;
            text-decoration: none;
            border-radius: 5px;
            font-weight: bold;
            margin: 20px 0;
            text-align: center;
        }
        .login-button:hover {
            background: linear-gradient(135deg, #16a34a, #15803d);
        }
        .alternative {
            background-color: #fff3cd;
            padding: 15px;
            border-radius: 5px;
            margin: 20px 0;
            border-left: 4px solid #ffc107;
        }
        .alternative p {
            margin: 0;
            font-size: 14px;
            color: #856404;
        }
        .alternative code {
            background-color: #e9ecef;
            padding: 2px 5px;
            border-radius: 3px;
            font-family: monospace;
            word-break: break-all;
        }
        .footer {
            background-color: #f8f9fa;
            padding: 20px;
            text-align: center;
            border-radius: 0 0 8px 8px;
            color: #666;
            font-size: 14px;
        }
        .highlight {
            background-color: #e7f5e7;
            padding: 15px;
            border-radius: 5px;
            margin: 20px 0;
            border: 1px solid #22c55e;
        }
        .highlight p {
            color: #155724;
            margin: 0;
            font-weight: 500;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🌱 AgroConnect</h1>
        </div>
        
        <div class="content">
            <h2>Delivery Notification</h2>
            
            <p>Hello {{ $beneficiaryName }},</p>
            
            <p>We're excited to inform you that your items from the <strong>{{ $programTitle }}</strong> program are now on their way to you!</p>
            
            <div class="highlight">
                <p>📦 Your items have been dispatched and are out for delivery to {{ $programBarangay }}.</p>
            </div>

            <div class="info-box">
                <h3>Program Details</h3>
                <p><strong>Program:</strong> {{ $programTitle }}</p>
                <p><strong>Location:</strong> {{ $programBarangay }}</p>
                @if($coordinatorName)
                <p><strong>Coordinator:</strong> {{ $coordinatorName }}</p>
                @endif
            </div>

            <div class="info-box">
                <h3>Items Being Delivered ({{ $itemsCount }})</h3>
                <div class="items-list">
                    @foreach($items as $item)
                    <div class="item-row">
                        @php
                            // Handle both array and object formats
                            $itemName = is_array($item) ? ($item['item_name'] ?? 'Item') : ($item->item_name ?? 'Item');
                            $quantity = is_array($item) ? ($item['quantity'] ?? 0) : ($item->quantity ?? 0);
                            $unit = is_array($item) ? ($item['unit'] ?? 'unit(s)') : ($item->unit ?? 'unit(s)');
                        @endphp
                        <div class="item-name">{{ $itemName }}</div>
                        <div class="item-details">
                            Quantity: {{ number_format($quantity, 2) }} {{ $unit }}
                        </div>
                    </div>
                    @endforeach
                </div>
            </div>

            <p><strong>What to expect:</strong></p>
            <ul style="color: #666; line-height: 1.8;">
                <li>Our coordinator will contact you to confirm the delivery schedule</li>
                <li>Please ensure someone is available to receive the items</li>
                <li>Have a valid ID ready for verification</li>
                <li>You may be asked to sign a receipt upon delivery</li>
            </ul>

            <p>You can track your delivery status and view more details by logging into your beneficiary account:</p>
            
            <div style="text-align: center;">
                <a href="https://palevioletred-fish-810230.hostingersite.com/beneficiary-login" class="login-button">Login to Your Account</a>
            </div>
            
            <div class="alternative">
                <p><strong>Don't have an account yet?</strong></p>
                <p>If you haven't registered yet, you can create an account using your registered email address.</p>
                <p>Or visit: <code>https://palevioletred-fish-810230.hostingersite.com/beneficiary-login</code></p>
            </div>

            <p style="margin-top: 30px;"><strong>Important Notes:</strong></p>
            <ul style="color: #666; line-height: 1.8;">
                <li>Please keep your contact number updated so our coordinator can reach you</li>
                <li>If you have any questions or concerns, please contact our support team</li>
                <li>Delivery times may vary depending on your location and weather conditions</li>
            </ul>
            
            <p>We appreciate your patience and look forward to delivering your items soon!</p>
            
            <p>Best regards,<br>
            The AgroConnect Team</p>
        </div>
        
        <div class="footer">
            <p>This is an automated message from AgroConnect. Please do not reply to this email.</p>
            <p>For support, contact: {{ $supportEmail }}</p>
            <p>© {{ date('Y') }} {{ $appName }}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>