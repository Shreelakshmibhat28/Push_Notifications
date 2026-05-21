# Real-Time Notification System

A scalable, distributed real-time notification system built with Node.js. It features a REST API, Web Push notifications, Server-Sent Events (SSE) for real-time delivery, background retry processing, and scheduled notification dispatching.

## Architecture

The system is decoupled into three primary Node.js processes, passing messages via RabbitMQ. This multi-process architecture ensures high availability, independent scalability, and robust fault tolerance.

### Components

1. **API Server** (`src/api/server.js`)
   - Built with Express.js.
   - Hosts the REST endpoints and serves the static frontend (`/public`).
   - Handles JWT-based authentication.
   - Manages **Server-Sent Events (SSE)** connections on `/notifications/stream` for real-time frontend updates.
   - Publishes immediate notification tasks to RabbitMQ.

2. **Background Worker** (`src/worker/worker.js`)
   - Consumes jobs from the RabbitMQ `notification_queue`.
   - Dispatches Web Push notifications using the `web-push` library.
   - Built-in **Retry Mechanism**: Automatically retries failed pushes up to 3 times.
   - **Dead Letter Queue (DLQ)**: Routes persistently failing messages to `notification_dlq` to prevent queue blocking and data loss.

3. **Scheduler** (`src/schedular/scheduler.js`)
   - Responsible for delayed or scheduled notifications.
   - Crunches a periodic background loop (every 5 seconds) to query MongoDB for notifications where `scheduleAt` has passed.
   - Pushes due notifications to RabbitMQ to be immediately consumed by the Worker.

### Data Stores
- **RabbitMQ**: Acts as the central message broker connecting the API, Scheduler, and Worker.
- **MongoDB**: The primary database storing user credentials, push subscriptions, and scheduled notification jobs.
- **Redis**: Used as a fast caching layer (configured via Docker Compose).

---

## Setup Instructions

### Prerequisites
- Node.js (v18+ recommended)
- Docker & Docker Compose
- MongoDB (Running locally or via Atlas)

### 1. Install Dependencies
Clone the repository, then install the Node.js packages:
```bash
npm install
```

### 2. Start Infrastructure (RabbitMQ & Redis)
The project includes a `docker-compose.yml` file to quickly spin up dependencies:
```bash
docker-compose up -d
```
*Note: This will start Redis on port 6379 and RabbitMQ on ports 5672/15672.*

### 3. Environment Variables
Create a `.env` file in the root directory. You can use the following configuration as a template:

```env
# Database
MONGODB_URL="mongodb://localhost:27017/notifications"

# Redis
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=not@2026$
REDIS_DB=db

# Web Push VAPID Keys (Generate via `npx web-push generate-vapid-keys`)
PUBLIC_KEY="YOUR_PUBLIC_KEY"
PRIVATE_KEY="YOUR_PRIVATE_KEY"

# RabbitMQ
RABBITMQ_URL="amqp://admin:admin@$5672@localhost:5672"

# Security
JWT_SECRET="your-secure-jwt-secret"
JWT_EXPIRES_IN=7d
```

### 4. Running the Application
The application requires all three core services to be running to function properly. You can run these in separate terminal windows:

**Start the API Server:**
```bash
npm run dev
```

**Start the Notification Worker:**
```bash
npm run worker
```

**Start the Scheduler:**
```bash
npm run scheduler
```

### 5. Testing
The project uses Vitest for testing. You can run the test suite using the following scripts:
- Run tests: `npm test`
- Run tests in watch mode: `npm run test:watch`
- Generate test coverage: `npm run test:coverage`
