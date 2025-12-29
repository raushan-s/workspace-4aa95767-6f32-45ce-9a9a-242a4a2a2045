# Cloudflare Integration Guide

This guide explains how to configure Cloudflare to protect your AI Studio site deployed on Vercel.

## Overview

Cloudflare provides multiple layers of protection:

- **WAF (Web Application Firewall)** - Blocks malicious requests
- **Bot Management** - Identifies and mitigates bad bots
- **Rate Limiting** - Edge-level request throttling
- **DDoS Protection** - Automatic mitigation
- **Page Rules** - Caching and security rules
- **Workers** - Edge validation and processing

## Prerequisites

- Vercel account and deployed site
- Cloudflare account with Pro or Business plan (for advanced features)
- Domain name (can use Cloudflare's free SSL for Vercel)
- Cloudflare API Token (for automation)

## Step 1: Add Your Site to Cloudflare

### Option A: Using Your Own Domain

1. **Sign up/log in** to Cloudflare
2. **Add your site** by entering your domain
3. **Update nameservers** at your registrar to Cloudflare's nameservers
4. **Wait for DNS propagation** (usually 15-30 minutes)

### Option B: Using Vercel Domain

1. **Add your Vercel domain** as a custom domain in Cloudflare
2. **Update DNS** to point to Cloudflare
3. **Configure SSL** to Full (strict)
4. **Verify** SSL is working

## Step 2: Connect Cloudflare to Vercel

### Method 1: Via Vercel Dashboard

1. Go to **Vercel Project Settings** → **Domains**
2. Click **Edit** next to your domain
3. Select **Cloudflare** as DNS provider
4. Vercel will provide the records to add to Cloudflare

### Method 2: Manual DNS Records

Add the following records in Cloudflare:

```
Type: CNAME
Name: @
Content: cname.vercel-dns.com
Proxy Status: Proxied (orange cloud)

Type: A
Name: www
Content: 76.76.21.21 (or your Vercel IP)
Proxy Status: Proxied (orange cloud)
```

⚠️ **Important:** Always keep Proxy Status as "Proxied" for security features.

## Step 3: Configure WAF Rules

### Custom WAF Rules

Navigate to: **Security** → **WAF** → **Custom WAF Rules**

#### Rule 1: Block SQL Injection

```
When incoming requests match:
Field: URI Path
Operator: contains
Value: ' OR 1=1

Then:
Action: Block
```

#### Rule 2: Block XSS Attempts

```
When incoming requests match:
Field: URI Query
Operator: matches regex
Value: <script[^>]*>.*?</script>

Then:
Action: Block
```

#### Rule 3: Block Common Attack Patterns

```
When incoming requests match:
Field: User Agent
Operator: matches regex
Value: (nikto|sqlmap|wpscan|nmap|masscan|zmap)

Then:
Action: Block
```

#### Rule 4: Protect API Endpoints

```
When incoming requests match:
Field: URI Path
Operator: starts with
Value: /api/

Then:
- Rate Limit: 100 per minute
- Action: Challenge (JavaScript challenge)
```

### Rate Limiting Rules

Navigate to: **Security** → **WAF** → **Rate Limiting Rules**

#### Rule 1: API Rate Limiting

```
When:
- URI Path starts with: /api/run
- Rate > 30 requests per minute

Then:
Action: Challenge (managed challenge)
```

#### Rule 2: Auth Rate Limiting

```
When:
- URI Path starts with: /api/auth
- Rate > 10 requests per 100 seconds

Then:
Action: Block (1 hour)
```

#### Rule 3: Global Rate Limiting

```
When:
- Rate > 100 requests per second

Then:
Action: Block (1 hour)
```

## Step 4: Configure Bot Management

Navigate to: **Security** → **Bot Management**

### Bot Fight Mode

```
Enable: Yes
Bot Fight Mode: Enabled
```

This challenges suspicious bots while allowing good bots.

### Verified Bots

Add these to your allowlist:

```
googlebot
bingbot
slurp
duckduckbot
baiduspider
yandexbot
```

### Bad Bots

These are automatically blocked:

```
semrush
ahrefs
mj12bot
dotbot
```

## Step 5: DDoS Protection

### HTTP DDoS Protection

Navigate to: **Security** → **Settings**

```
Underattack Mode: Auto (recommended)
Security Level: High
Browser Integrity Check: On
```

### L7 DDoS Protection (Enterprise)

For advanced DDoS protection, consider upgrading to Cloudflare Enterprise.

## Step 6: Page Rules (Caching)

Navigate to: **Rules** → **Page Rules**

### Rule 1: Cache Static Assets

```
URL Pattern: *assets/*

Settings:
- Cache Level: Cache Everything
- Edge Cache TTL: 1 month
- Browser Cache TTL: 1 year
```

### Rule 2: Cache API Responses (Read-only)

```
URL Pattern: /api/blog/*
Matching: On

Settings:
- Cache Level: Standard
- Edge Cache TTL: 5 minutes
- Bypass Cache on Cookie: On
```

### Rule 3: Disable Caching for Auth

```
URL Pattern: /api/auth/*

Settings:
- Cache Level: Bypass
```

## Step 7: Security Headers

Navigate to: **Security** → **Settings** → **Edge Certificates** → **Always Use HTTPS**

```
Always Use HTTPS: On
Minimum TLS Version: 1.2
Opportunistic Encryption: On
TLS 1.3: On
```

Navigate to: **Security** → **Settings**

### HSTS

```
Enable Strict Transport Security (HSTS): On
Max-Age: 31536000 (1 year)
Include Subdomains: On
Preload: On
```

### Security Headers

Navigate to: **Rules** → **Transform Rules** → **Modify Response Header**

```
When: Any
Then:
Set Header: X-Frame-Options
Value: DENY

Set Header: X-Content-Type-Options
Value: nosniff

Set Header: Referrer-Policy
Value: strict-origin-when-cross-origin

Set Header: Permissions-Policy
Value: camera=(), microphone=(), geolocation=()
```

## Step 8: Cloudflare Workers (Optional)

For advanced validation at the edge, use Cloudflare Workers.

### Example: Validate API Keys Before Reaching Origin

```javascript
// worker.js
addEventListener('fetch', (event) => {
  if (event.request.url.includes('/api/run')) {
    const apiKey = event.request.headers.get('Authorization')

    // Simple format check
    if (!apiKey || !apiKey.startsWith('Bearer sk-')) {
      return new Response('Invalid API key format', { status: 400 })
    }
  }

  event.respondWith(fetch(event.request))
})
```

Deploy the worker:

```bash
npm install -g wrangler
wrangler login
wrangler publish worker.js
```

Connect to your route:

```
Route Pattern: yourdomain.com/api/*
Worker: your-worker-name
```

## Step 9: Monitoring & Alerts

### Analytics Dashboard

Navigate to: **Analytics & Logs** → **Security Events**

Monitor:
- WAF events
- Bot fights
- Rate limit blocks
- Firewall events

### Security Alerts

Navigate to: **Security** → **Settings** → **Security Events**

Configure email alerts for:

```
- WAF rule matches
- Rate limit exceeded
- Under Attack Mode activated
- Bot Fight Mode engaged
```

## Step 10: Automate with Cloudflare API

Get your API token: **My Profile** → **API Tokens**

### Example: Update WAF Rules via API

```bash
curl -X POST "https://api.cloudflare.com/client/v4/zones/$ZONE_ID/firewall/rules" \
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  -H "Content-Type: application/json" \
  --data '{
    "description": "Block SQL injection",
    "filter": {
      "expression": "http.request.uri.path contains \" OR 1=1\""
    },
    "action": "block"
  }'
```

## Step 11: Testing Your Configuration

### Test 1: Security Headers

```bash
curl -I https://yourdomain.com
```

Look for:
```
Strict-Transport-Security: max-age=31536000
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
```

### Test 2: WAF Rules

```bash
curl "https://yourdomain.com/api/test?input=' OR 1=1"
```

Should receive: 403 Forbidden

### Test 3: Rate Limiting

```bash
for i in {1..100}; do
  curl "https://yourdomain.com/api/test"
done
```

Should be rate-limited after ~30 requests.

### Test 4: Caching

```bash
curl -I https://yourdomain.com/assets/logo.svg
```

Look for:
```
CF-Cache-Status: HIT
```

## Minimum Viable Secure Setup

If you can't implement everything, prioritize:

### Priority 1 (Must Have)

- ✅ Add domain to Cloudflare
- ✅ Enable proxying (orange cloud)
- ✅ Enable Always Use HTTPS
- ✅ Enable HSTS
- ✅ Configure basic WAF rules for SQLi/XSS
- ✅ Set up rate limiting for /api/*

### Priority 2 (Should Have)

- ✅ Bot Fight Mode
- ✅ Verified bot allowlist
- ✅ Cache static assets
- ✅ Security headers (X-Frame-Options, etc.)

### Priority 3 (Nice to Have)

- ✅ Custom WAF rules for specific attacks
- ✅ Cloudflare Workers for edge validation
- ✅ Advanced caching strategies
- ✅ Detailed monitoring and alerts

## Troubleshooting

### Issue: 502 Bad Gateway

**Cause:** Cloudflare can't reach Vercel origin

**Solution:**
1. Check DNS records are correct
2. Verify SSL settings (Full, strict)
3. Check Vercel is online

### Issue: Too Many Redirects

**Cause:** SSL misconfiguration

**Solution:**
1. Set SSL to Full (strict) in Cloudflare
2. Disable "Always Use HTTPS" temporarily
3. Enable after verifying HTTPS works

### Issue: API Requests Blocked

**Cause:** WAF rule is too strict

**Solution:**
1. Review Security Events in Cloudflare dashboard
2. Adjust WAF rule expression
3. Add rate limiting exceptions for known IPs

### Issue: Performance Issues

**Cause:** Cloudflare caching not working

**Solution:**
1. Verify Page Rules are active
2. Check Cache-Control headers
3. Purge cache manually if needed

## Resources

- [Cloudflare Security Documentation](https://developers.cloudflare.com/firewall/)
- [Cloudflare Workers Documentation](https://developers.cloudflare.com/workers/)
- [Cloudflare API Documentation](https://api.cloudflare.com/)
- [Cloudflare Learning Center](https://developers.cloudflare.com/learning/)

---

Last updated: 2024-01-15
Version: 1.0.0
