# Vault Kit Server

Express.js backend server for Vault Kit, providing RESTful API endpoints for account management, product catalog, subscription handling, and payment processing with Stripe integration.

## Features

- 🔐 **Authentication & Authorization**: JWT token-based authentication using Supabase Auth
- 💳 **Payment Processing**: Stripe integration for checkout sessions and customer portal
- 📦 **Product Management**: CRUD operations for products
- 👤 **Account Management**: User account operations with Row Level Security (RLS)
- 🔄 **Subscription Management**: Full subscription lifecycle management
- 📁 **Resource Management**: Resource download capabilities
- 🛡️ **Row Level Security**: Supabase RLS policies for secure data access

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Payment Processing**: Stripe
- **Environment Management**: dotenv

## Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0
- Supabase account and project
- Stripe account (for payment features)

## Installation

1. Clone the repository and navigate to the server directory:
```bash
cd server
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the root directory (parent of server directory) with the following variables:
```env
# Supabase Configuration
SUPABASE_PROJECT_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Stripe Configuration
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret

# Server Configuration
PORT=3000
NODE_ENV=development
```

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `SUPABASE_PROJECT_URL` | Your Supabase project URL | Yes |
| `SUPABASE_ANON_KEY` | Supabase anonymous/public key | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (for admin operations) | Yes |
| `STRIPE_SECRET_KEY` | Stripe secret API key | Yes |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret | Yes (for webhooks) |
| `PORT` | Server port number | No (defaults to 3000) |
| `NODE_ENV` | Environment mode (development/production) | No |

## Running the Project

### Development Mode

Start the server with auto-reload using nodemon:
```bash
npm run dev
```

### Production Mode

Start the server:
```bash
npm start
```

The server will start on `http://localhost:3000` (or the port specified in your `.env` file).

## API Endpoints

### Health Check

- **GET** `/api/health` - Server health check (public)

### Authentication

All protected routes require a Bearer token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

### Account Routes

- **GET** `/api/accounts` - Get all accounts (protected)
- **GET** `/api/accounts/me` - Get current user's account (protected)
- **GET** `/api/accounts/user/:userId` - Get account by user ID (protected)
- **GET** `/api/accounts/:id` - Get account by ID (protected)
- **POST** `/api/accounts` - Create new account (protected)
- **PUT** `/api/accounts/:id` - Update account (protected)
- **PATCH** `/api/accounts/:id` - Partially update account (protected)
- **DELETE** `/api/accounts/:id` - Delete account (protected)

### Product Routes

- **GET** `/api/products` - Get all products (public)
- **GET** `/api/products/:id` - Get product by ID (public)
- **POST** `/api/products` - Create new product (public)
- **PUT** `/api/products/:id` - Update product (public)
- **PATCH** `/api/products/:id` - Partially update product (public)
- **DELETE** `/api/products/:id` - Delete product (public)

### Subscription Routes

- **GET** `/api/subscriptions` - Get all subscriptions (protected)
- **GET** `/api/subscriptions/:id` - Get subscription by ID (protected)
- **POST** `/api/subscriptions` - Create new subscription (protected)
- **PUT** `/api/subscriptions/:id` - Update subscription (protected)
- **PATCH** `/api/subscriptions/:id` - Partially update subscription (protected)
- **DELETE** `/api/subscriptions/:id` - Delete subscription (protected)

### Payment Routes

- **POST** `/api/payments/create-checkout-session` - Create Stripe checkout session (protected)
- **POST** `/api/payments/create-customer-portal-session` - Create Stripe customer portal session (protected)
- **POST** `/api/payments/webhooks` - Stripe webhook endpoint (public, requires raw body)

### Resource Routes

- **GET** `/api/resources/:resourceId/download` - Download resource template (protected)

## Authentication

The API uses JWT tokens from Supabase Auth. To authenticate:

1. Obtain a JWT token from Supabase Auth (client-side)
2. Include it in the Authorization header:
   ```
   Authorization: Bearer <your_jwt_token>
   ```

The `validateToken` middleware verifies the token and attaches the user object to `req.user` and the token to `req.token` for use in controllers and models.

## Project Structure

```
server/
├── config/           # Configuration files
│   ├── database.js   # Database configuration
│   └── supabase.js   # Supabase client setup
├── controllers/      # Route controllers
│   ├── accounts.js
│   ├── payments.js
│   ├── products.js
│   ├── resources.js
│   ├── subscriptions.js
│   └── index.js
├── lib/              # Utility libraries
│   ├── stripe_checkout_sessions.js
│   └── stripe_customer_portal_sessions.js
├── middleware/       # Express middleware
│   └── auth.js       # Authentication middleware
├── models/           # Data models
│   ├── account.js
│   ├── product.js
│   ├── subscription.js
│   └── index.js
├── routes/           # Route definitions
│   └── index.js
├── app.js            # Express app configuration
├── server.js         # Server entry point
└── package.json      # Dependencies and scripts
```

## Row Level Security (RLS)

This project uses Supabase Row Level Security policies. When making database queries that need to respect RLS:

1. Use the `validateToken` middleware in your routes
2. Pass `req.token` from controllers to models
3. Use `createUserClient(userToken)` in models to create a user-specific Supabase client

See `EXAMPLE_RLS_USAGE.md` for detailed implementation examples.

## Error Handling

The API includes global error handling middleware that:
- Catches unhandled errors
- Returns appropriate HTTP status codes
- Provides error messages in JSON format

## Stripe Webhooks

The Stripe webhook endpoint (`/api/payments/webhooks`) requires raw body parsing for signature verification. This route is configured separately from other routes to handle raw request bodies.

## Development

### Scripts

- `npm start` - Start the server in production mode
- `npm run dev` - Start the server in development mode with auto-reload

### Adding New Routes

1. Create controller functions in `controllers/`
2. Export them from `controllers/index.js`
3. Add routes in `routes/index.js`
4. Use `validateToken` middleware for protected routes

## License

ISC

## Support

For issues and questions, please refer to the project documentation or contact the development team.
