# 🚀 AI Studio - Portfolio + Product Site

A production-ready Next.js portfolio and AI product showcase site with enterprise-grade security, Supabase authentication, and encrypted API key management.

## ✨ Features

### 🎨 Modern Frontend
- **Next.js 15** with App Router and React Server Components
- **Tailwind CSS 4** with shadcn/ui component library
- **Responsive design** with mobile-first approach
- **Smooth animations** powered by Framer Motion
- **Dark mode** support

### 🔒 Enterprise Security
- **KMS Envelope Encryption** for API key storage (AWS KMS + AES-GCM)
- **Zero-knowledge architecture** - plaintext keys never persisted
- **Rate limiting** with Redis-backed token bucket algorithm
- **Circuit breakers** to prevent cascading failures
- **Security headers** (CSP, HSTS, X-Frame-Options, etc.)
- **CSRF protection** with double-submit cookie pattern
- **Input validation** with Zod schemas

### 🔐 Authentication & Authorization
- **Supabase Auth** for user management
- **Magic link** authentication
- **OAuth support** (GitHub, Google)
- **Role-based access control** (User, Admin)
- **Secure sessions** with httpOnly cookies

### 🤖 AI Product Demos
- **Text Transform** - AI-powered text editing and summarization
- **Image Generator** - Create images from text descriptions
- **Text to Speech** - Convert text to natural speech
- **Multi-provider support** - OpenAI, Anthropic, Azure OpenAI
- **Streaming responses** for real-time output

### 📊 Monitoring & Observability
- **Sentry** error tracking (server + client)
- **Usage logging** with cost estimation
- **Rate limit monitoring** with circuit breakers
- **Alerts** via Slack and PagerDuty
- **Admin dashboard** for key and usage management

### 🌐 DDoS & Bot Protection
- **Cloudflare integration** guide included
- **WAF rules** for SQLi, XSS, and common attacks
- **Bot management** with verified bot allowlist
- **Edge rate limiting** to protect API endpoints

## 🏗️ Technology Stack

- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript 5
- **Styling:** Tailwind CSS 4 + shadcn/ui
- **Database:** Prisma ORM with SQLite
- **Auth:** Supabase Auth
- **Encryption:** AWS KMS + AES-256-GCM
- **Rate Limiting:** Redis with ioredis
- **Error Tracking:** Sentry
- **Deployment:** Vercel
- **CDN:** Cloudflare

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ or Bun
- Git
- Supabase account (free tier works)
- AWS account (for KMS encryption)
- Redis instance (Upstash, Redis Cloud, or self-hosted)

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/ai-studio.git
cd ai-studio

# Install dependencies
bun install

# Copy environment variables template
cp .env.example .env

# Edit .env with your configuration
nano .env
```

### Local Development

```bash
# Generate Prisma client
bun run db:generate

# Push database schema
bun run db:push

# Start development server
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

### Using Mock KMS (Local Dev)

For local development without AWS KMS, set:

```bash
# In .env
LOCAL_MOCK_KMS=true
MOCK_ENCRYPTION_KEY=01234567890123456789012345678901
```

⚠️ **Warning:** Mock mode is NOT secure for production!

## 📦 Environment Variables

See [.env.example](.env.example) for all available variables.

### Required for Production

```bash
# Database
DATABASE_URL="file:./db/custom.db"

# Supabase
NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"

# AWS KMS
AWS_KMS_KEY_ID="arn:aws:kms:region:account-id:key/key-id"
AWS_ACCESS_KEY_ID="your-access-key"
AWS_SECRET_ACCESS_KEY="your-secret-key"
KMS_REGION="us-east-1"

# Redis
REDIS_URL="redis://localhost:6379"

# Sentry
SENTRY_DSN="https://your-dsn@sentry.io/project-id"

# Site
NEXT_PUBLIC_SITE_URL="https://yourdomain.com"
ALLOWED_ORIGINS="https://yourdomain.com"
```

### Optional

```bash
# Demo keys (limited use)
DEMO_PROVIDER_KEY_OPENAI="sk-..."

# Alerts
SLACK_WEBHOOK_URL="https://hooks.slack.com/..."
PAGERDUTY_KEY="your-key"

# Cloudflare
CLOUDFLARE_API_TOKEN="your-token"
CLOUDFLARE_ZONE_ID="your-zone-id"
```

## 🌍 Deployment to Vercel

### Step 1: Connect GitHub to Vercel

1. Go to [vercel.com](https://vercel.com)
2. Click "Add New Project"
3. Import from GitHub
4. Select your repository

### Step 2: Configure Environment Variables

In Vercel Project Settings → **Environment Variables**, add:

**Database:**
```
DATABASE_URL
```
Value: `file:./db/custom.db` (or your PostgreSQL connection string)

**Supabase:**
```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
```

Get these from Supabase Project Settings → API

**AWS KMS:**
```
AWS_KMS_KEY_ID
AWS_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY
KMS_REGION
```

Get these from AWS KMS console

**Redis:**
```
REDIS_URL
```
Get this from Upstash, Redis Cloud, or your self-hosted Redis

**Sentry:**
```
SENTRY_DSN
SENTRY_AUTH_TOKEN
```
Get these from Sentry project settings

**Site:**
```
NEXT_PUBLIC_SITE_URL
ALLOWED_ORIGINS
```

### Step 3: Deploy

```bash
# Push to GitHub
git add .
git commit -m "Initial commit"
git push origin main
```

Vercel will automatically deploy on push.

### Step 4: Configure Build Settings

In Vercel Project Settings:

```
Framework Preset: Next.js
Build Command: bun run build
Output Directory: .next/standalone
Install Command: bun install
```

### Step 5: Add Custom Domain (Optional)

1. In Vercel, go to **Domains** → **Add**
2. Enter your domain
3. Follow Vercel's DNS instructions

### Step 6: Connect Cloudflare (Recommended)

Follow the [Cloudflare Integration Guide](CLOUDFLARE.md) to secure your site with Cloudflare.

## 🔒 Security Setup

### 1. AWS KMS Configuration

Create a KMS Customer Master Key (CMK):

```bash
# Using AWS CLI
aws kms create-key \
  --description "AI Studio API Key Encryption" \
  --key-usage ENCRYPT_DECRYPT \
  --region us-east-1

# Note the KeyId from the response
```

Set the Key ARN as `AWS_KMS_KEY_ID` in your environment variables.

### 2. Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **Project Settings** → **API**
3. Copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - anon public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - service_role key → `SUPABASE_SERVICE_ROLE_KEY`

### 3. Redis Setup

**Option A: Upstash (Recommended)**

1. Create free account at [upstash.com](https://upstash.com)
2. Create a new Redis database
3. Copy the connection URL → `REDIS_URL`

**Option B: Redis Cloud**

1. Create account at [redis.com](https://redis.com)
2. Create a new database
3. Copy the connection URL → `REDIS_URL`

### 4. Sentry Setup

1. Create project at [sentry.io](https://sentry.io)
2. Select Next.js as platform
3. Copy DSN → `SENTRY_DSN`
4. Create auth token for releases → `SENTRY_AUTH_TOKEN`

## 📊 Database Migrations

### Initial Setup

```bash
# Generate Prisma client
bun run db:generate

# Push schema to database
bun run db:push
```

### Making Changes

1. Edit `prisma/schema.prisma`
2. Run `bun run db:push` (development) or `bun run db:migrate` (production)

### Reset Database (Development Only)

```bash
bun run db:reset
```

## 🧪 Testing

```bash
# Run ESLint
bun run lint

# Run tests (when implemented)
bun test
```

## 📝 Development Workflow

1. **Feature Branch:**
   ```bash
   git checkout -b feature/your-feature
   ```

2. **Make Changes:**
   - Edit code
   - Test locally
   - Run `bun run lint`

3. **Commit & Push:**
   ```bash
   git add .
   git commit -m "Add your feature"
   git push origin feature/your-feature
   ```

4. **Create Pull Request:**
   - Via GitHub UI
   - Request review

5. **Merge:**
   - After approval
   - Vercel auto-deploys

## 🔍 Monitoring

### View Logs

```bash
# Vercel logs (in production)
vercel logs

# Check dev server log
cat dev.log
```

### Sentry Dashboard

Visit your Sentry project dashboard to view:
- Error reports
- Performance metrics
- Release tracking
- User feedback

### Admin Dashboard

Access at `/admin` (requires admin role):
- View active keys
- Monitor usage
- Revoke keys
- View errors

## 📚 Documentation

- [SECURITY.md](SECURITY.md) - Security practices and key handling
- [CLOUDFLARE.md](CLOUDFLARE.md) - Cloudflare protection guide
- [worklog.md](worklog.md) - Development work log

## 🤝 Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For issues and questions:

- **GitHub Issues:** [Create an issue](https://github.com/yourusername/ai-studio/issues)
- **Email:** support@yourdomain.com
- **Consulting:** [Book a session](https://yourdomain.com/consulting)

## 🙏 Acknowledgments

- Next.js team for the amazing framework
- Supabase for the great auth/database solution
- shadcn for the beautiful component library
- All open source contributors

---

Built with ❤️ for the developer community. Powered by AI productivity. 🚀
