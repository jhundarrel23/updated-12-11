# SSL Certificate Error Fix Guide

## Error: "Trust anchor for certification path not found"

This error occurs when Android cannot verify the SSL certificate of your Hostinger server.

## Solutions

### Solution 1: Verify Your Hostinger SSL Certificate (Recommended)

1. **Check your SSL certificate is valid:**
   - Visit your API URL in a browser: `https://your-domain.com`
   - Check if the certificate is valid and not expired
   - Ensure it's from a trusted Certificate Authority (CA)

2. **Common issues:**
   - Self-signed certificate (not trusted by Android)
   - Expired certificate
   - Certificate chain incomplete
   - Certificate doesn't match the domain

3. **Fix on Hostinger:**
   - Go to Hostinger control panel
   - Check SSL/TLS settings
   - Ensure SSL certificate is properly installed
   - Use Let's Encrypt or a trusted CA certificate

### Solution 2: Update API URL Configuration

1. **Set your environment variable:**
   Create a `.env` file in `mobile-agro/`:
   ```
   EXPO_PUBLIC_API_URL=https://your-domain.com/api
   ```
   Replace `your-domain.com` with your actual Hostinger domain.

2. **Or update directly in code:**
   Edit `mobile-agro/src/api/axiosInstance.js`:
   ```javascript
   const API_URL = process.env.EXPO_PUBLIC_API_URL || 'https://your-domain.com/api';
   ```

### Solution 3: For Development (Temporary - Not Recommended for Production)

If you need to test with a self-signed certificate during development:

**Note:** This only works with custom builds, NOT with Expo Go.

1. Update `network_security_config.xml` to trust your specific domain
2. Build a custom APK/IPA (not Expo Go)

### Solution 4: Use Custom Build (For Production)

Since Expo Go has limitations with SSL configuration:

1. **Build a custom app:**
   ```bash
   eas build --platform android
   ```

2. The `network_security_config.xml` will be included in the custom build

3. This allows more control over SSL certificate handling

## Quick Checklist

- [ ] Verify SSL certificate is valid on Hostinger
- [ ] Update API URL to use HTTPS (not HTTP)
- [ ] Ensure certificate is from a trusted CA (Let's Encrypt, etc.)
- [ ] Check certificate expiration date
- [ ] Verify domain matches certificate
- [ ] Test API URL in browser first
- [ ] Update `EXPO_PUBLIC_API_URL` environment variable

## Testing Your SSL Certificate

1. **In Browser:**
   - Visit: `https://your-domain.com`
   - Check for padlock icon
   - Click padlock to view certificate details

2. **Using OpenSSL:**
   ```bash
   openssl s_client -connect your-domain.com:443 -showcerts
   ```

3. **Online Tools:**
   - SSL Labs: https://www.ssllabs.com/ssltest/
   - Enter your domain to check certificate validity

## Common Hostinger SSL Issues

1. **Free SSL (Let's Encrypt):**
   - Usually works fine, but may need renewal
   - Check auto-renewal is enabled

2. **Paid SSL:**
   - Ensure it's properly installed
   - Check certificate chain is complete

3. **Domain Mismatch:**
   - Certificate must match your exact domain
   - Include `www.` if your domain uses it

## Still Having Issues?

1. **Check Hostinger Support:**
   - Contact Hostinger support to verify SSL installation
   - Ask them to check certificate chain

2. **Alternative:**
   - Use a reverse proxy (Cloudflare) with valid SSL
   - Or use a different hosting provider with better SSL support

## Important Notes

- **Expo Go Limitations:** Expo Go uses system SSL validation, so you cannot bypass certificate checks
- **Production:** Always use valid SSL certificates from trusted CAs
- **Security:** Never disable SSL validation in production apps

