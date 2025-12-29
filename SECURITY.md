# Security Policy

This document outlines the security practices, key handling procedures, and incident response plan for the AI Studio portfolio + product site.

## Overview

This application implements defense-in-depth security principles with multiple layers of protection:

1. **KMS Envelope Encryption** for API key storage
2. **Zero-knowledge architecture** - plaintext keys never persisted
3. **Rate limiting and quotas** to prevent abuse
4. **Secure session management** via Supabase
5. **Circuit breakers** to handle provider failures
6. **Comprehensive input validation** and sanitization
7. **Security headers** (CSP, HSTS, X-Frame-Options)
8. **CSRF protection** with double-submit pattern

## Key Handling

### API Key Storage Flow

**Encryption (User provides API key):**

```
1. User submits API key (transmitted over HTTPS)
2. Server generates data key via AWS KMS (GenerateDataKey)
3. Server encrypts API key using AES-256-GCM with plaintext data key
4. Server stores:
   - encrypted API key (ciphertext_blob)
   - KMS-encrypted data key (encrypted_data_key)
   - KMS CMK ARN (kms_key_id)
5. Plaintext data key is zeroed from memory
6. Plaintext API key never persisted to disk or logs
```

**Decryption (Making an API request):**

```
1. User initiates request to /api/run
2. Server retrieves encrypted data and encrypted data key from DB
3. Server decrypts data key using AWS KMS (Decrypt)
4. Server decrypts API key using AES-256-GCM with decrypted data key
5. Server makes API call to provider using decrypted key
6. Server zeros both decrypted keys from memory
7. Provider returns response to user
```

### Key Rotation

**Routine Rotation:**

- Recommended: Rotate KMS CMKs every 90 days
- Process:
  1. Create new KMS CMK
  2. Update `AWS_KMS_KEY_ID` in environment variables
  3. Existing keys remain encrypted with old key
  4. On next use, keys will be encrypted with new key
  5. Optionally batch re-encrypt all keys (migration script)

**Emergency Rotation:**

If a key is compromised:

```bash
# 1. Disable the compromised KMS key immediately via AWS console
# 2. Create a new KMS CMK
# 3. Update AWS_KMS_KEY_ID environment variable
# 4. All existing keys will fail to decrypt - users must re-enter them
# 5. Notify affected users via email
```

### Emergency Key Revocation

If a user's API key is compromised:

1. **Immediate Actions:**
   - Delete the encrypted key from database (DELETE from provider_keys)
   - This removes all encrypted data and cannot be undone
   - User must re-enter their API key to continue using the service

2. **Steps:**
   ```sql
   -- Via admin dashboard or direct database access
   DELETE FROM provider_keys
   WHERE user_id = 'user-id' AND provider = 'openai' AND id = 'key-id';
   ```

3. **Alternative: Disable without deleting**
   ```sql
   UPDATE provider_keys
   SET is_active = false
   WHERE user_id = 'user-id' AND id = 'key-id';
   ```

4. **Notification:**
   - Send email to user explaining the key was revoked
   - Provide steps to add a new API key
   - Check logs for suspicious usage patterns

## Authentication & Authorization

### Supabase Auth

- **Client:** Uses anon key for public operations
- **Server:** Uses service_role key for admin operations
- **Sessions:** JWT tokens stored in httpOnly cookies
- **Token Rotation:** Automatic via Supabase
- **MFA:** Optional TOTP support for enterprise customers

### Session Security

```
Cookie Settings:
- httpOnly: true (not accessible via JavaScript)
- secure: true (HTTPS only in production)
- sameSite: strict (prevents CSRF)
- maxAge: 1 week (refresh tokens extend sessions)
```

### Permission Levels

1. **Anonymous:**
   - Limited demo access
   - Rate-limited by IP
   - No key storage

2. **Authenticated User:**
   - Can store encrypted API keys
   - Higher rate limits
   - Quota management

3. **Admin:**
   - Access to admin dashboard
   - Can view usage logs
   - Can revoke keys
   - Can manage users

## Rate Limiting & Abuse Prevention

### Redis Token Bucket

- **Global per-IP limit:** 100 requests/hour
- **Authenticated user:** 30 requests/minute to /api/run
- **Admin endpoints:** 1000 requests/minute
- **Auth endpoints:** 10 requests/100 seconds

### Circuit Breaker

- Opens after 5 consecutive failures
- Stays open for 60 seconds
- Half-open state attempts recovery
- Prevents cascading failures

### Quota Management

- **Default quota:** 1000 requests/day per user
- **Quota reset:** Automatic after 24 hours
- **Overage:** Rejects requests with 429 status
- **Admin override:** Can adjust per-user limits

## Input Validation

### All API Endpoints

- **Schema validation:** Zod schemas
- **Type checking:** TypeScript throughout
- **Length limits:** Prevents DoS attacks
- **Content type:** Enforced per endpoint

### Content Moderation

For image generation and text processing:

```typescript
// Example moderation check
const moderationResult = await openai.moderations.create({
  input: userInput,
})

if (moderationResult.results[0].flagged) {
  return { error: 'Content violates policy' }
}
```

## Logging & Monitoring

### What We Log

- **User ID** (when authenticated)
- **Provider** (openai, anthropic, azure)
- **Endpoint** (product used)
- **Status** (success/error)
- **Timestamp**
- **IP Address**
- **Duration** (for successful requests)

### What We DON'T Log

- ❌ API keys (never logged)
- ❌ Decrypted data keys
- ❌ Request bodies containing sensitive data
- ❌ Response bodies from providers

### Log Retention

- **Usage logs:** 90 days
- **Error logs:** 30 days
- **Security events:** 365 days
- **IP addresses:** 90 days

### Alerts

- **High usage:** Email + Slack alert
- **Error rate spike:** Slack + PagerDuty
- **Failed auth attempts:** Slack after 10 failures
- **Circuit breaker opens:** Immediate Slack alert

## Data Privacy

### Data at Rest

- **API keys:** KMS envelope encryption
- **User data:** SQLite with file encryption (optional)
- **Logs:** No sensitive data in logs

### Data in Transit

- **HTTPS only** in production
- **TLS 1.2+** required
- **HSTS headers** enforce HTTPS

### Data Retention

- **User accounts:** Retained until user requests deletion
- **Usage logs:** 90 days
- **Encrypted keys:** Retained until user revokes them
- **Demo data:** Not stored (ephemeral)

## Security Headers

All responses include:

```
Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-eval'; ...
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

## Cloudflare Protection

### WAF Rules

- Block SQL injection patterns
- Block XSS attack patterns
- Block known malicious user agents
- Rate limit per-IP

### Bot Management

- Challenge suspicious bots
- Block known bad bots
- Allow good bots (Google, Bing)

### DDoS Protection

- Automatic mitigation
- Edge caching for static assets
- Rate limiting at edge

## Local Development Security

### Mock Mode

For local development, set:
```bash
LOCAL_MOCK_KMS=true
```

⚠️ **WARNING:** Mock mode is NOT secure for production!

### Environment Variables

Never commit `.env` file to git. Use `.env.example` as template.

### Secrets Management

- Use Vercel Environment Variables for production
- Use Vercel Secrets for sensitive values
- Never hardcode secrets in code

## Incident Response

### Security Incident Procedure

1. **Detection**
   - Automated alerts fire (Slack/PagerDuty)
   - Monitor dashboards for anomalies
   - Review error logs and usage patterns

2. **Assessment**
   - Determine scope and severity
   - Identify affected systems/data
   - Estimate potential impact

3. **Containment**
   - Disable compromised keys or accounts
   - Rotate credentials
   - Block malicious IPs
   - Enable additional rate limits

4. **Eradication**
   - Patch vulnerabilities
   - Remove malicious code
   - Update security rules

5. **Recovery**
   - Restore from backups if needed
   - Verify systems are clean
   - Gradually restore service

6. **Post-Incident**
   - Document the incident
   - Update security practices
   - Improve monitoring/alerts
   - Notify affected users if required

### Reporting Security Issues

If you discover a security vulnerability:

1. **Do NOT** create a public issue
2. **Email:** security@yourdomain.com
3. **Include:**
   - Description of vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (if any)
4. **Response time:** Within 48 hours
5. **Bounty:** Eligible for bug bounty program

## Compliance

This application follows:

- **OWASP Top 10** security best practices
- **GDPR** data protection requirements
- **CCPA** privacy requirements
- **SOC 2** principles (for enterprise customers)

## Security Best Practices for Users

1. **API Keys:**
   - Never share your API keys
   - Use separate keys for different apps
   - Rotate keys regularly
   - Delete keys when not needed

2. **Account Security:**
   - Use strong, unique passwords
   - Enable MFA when available
   - Review connected apps regularly
   - Report suspicious activity

3. **Data Privacy:**
   - Don't process sensitive personal data
   - Review generated content before use
   - Understand content usage policies

## Version History

- **v1.0.0** - Initial security policy
  - KMS envelope encryption
  - Rate limiting
  - Security headers
  - Logging & monitoring

---

Last updated: 2024-01-15
Next review date: 2024-04-15
