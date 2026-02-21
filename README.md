# TaskFlow Planner

A simple task planner application built with Node.js and Express. This is a standalone project that can be deployed to AWS and monitored by HelixAI through AWS CloudWatch logs.

## Features

- Kanban board & list view for task management
- Create, update, delete tasks with priority levels
- Real-time health monitoring endpoint
- Structured JSON logging (CloudWatch-ready)
- Dark-themed modern UI

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Start production server
npm start
```

Open http://localhost:4000 in your browser.

## Project Structure

```
mini_project/
├── server.js          # Express API server
├── logger.js          # Winston logger (JSON structured logs)
├── package.json
├── Dockerfile
├── .env
├── logs/              # Generated at runtime — CloudWatch reads these
│   ├── app.log        # All logs (JSON format)
│   └── error.log      # Error logs only
└── public/
    ├── index.html     # Frontend HTML
    ├── style.css      # Dark-themed styles
    └── app.js         # Frontend JavaScript
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks` | List all tasks (supports ?status= and ?priority= filters) |
| GET | `/api/tasks/stats` | Get task statistics |
| POST | `/api/tasks` | Create a new task |
| PUT | `/api/tasks/:id` | Update a task |
| DELETE | `/api/tasks/:id` | Delete a task |
| GET | `/api/health` | Health check |

## Docker

```bash
docker build -t taskflow-planner .
docker run -d -p 4000:4000 --name taskflow taskflow-planner
```
