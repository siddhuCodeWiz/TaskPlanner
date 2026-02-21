require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');
const logger = require('./logger');

const app = express();
const PORT = process.env.PORT || 4000;

// Ensure logs directory exists
if (!fs.existsSync('logs')) fs.mkdirSync('logs');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info('HTTP Request', {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      userAgent: req.get('user-agent'),
    });
    // Log slow requests as warnings
    if (duration > 1000) {
      logger.warn('Slow request detected', { method: req.method, path: req.path, duration: `${duration}ms` });
    }
  });
  next();
});

// ─── In-Memory Task Store ───────────────────────────────────────────────────
let tasks = [
  { id: uuidv4(), title: 'Set up project infrastructure', description: 'Configure CI/CD pipeline and Docker', status: 'completed', priority: 'high', createdAt: new Date('2025-02-18').toISOString(), completedAt: new Date('2025-02-19').toISOString() },
  { id: uuidv4(), title: 'Design database schema', description: 'Create ERD for the application', status: 'in-progress', priority: 'high', createdAt: new Date('2025-02-19').toISOString(), completedAt: null },
  { id: uuidv4(), title: 'Implement authentication', description: 'Add JWT-based auth flow', status: 'todo', priority: 'medium', createdAt: new Date('2025-02-20').toISOString(), completedAt: null },
  { id: uuidv4(), title: 'Write unit tests', description: 'Cover critical business logic', status: 'todo', priority: 'low', createdAt: new Date('2025-02-20').toISOString(), completedAt: null },
  { id: uuidv4(), title: 'Deploy to staging', description: 'Push to AWS staging environment', status: 'todo', priority: 'medium', createdAt: new Date('2025-02-21').toISOString(), completedAt: null },
];

// ─── API Routes ─────────────────────────────────────────────────────────────

// GET /api/tasks — list all tasks
app.get('/api/tasks', (req, res) => {
  const { status, priority } = req.query;
  let filtered = [...tasks];
  if (status) filtered = filtered.filter(t => t.status === status);
  if (priority) filtered = filtered.filter(t => t.priority === priority);

  logger.info('Tasks fetched', { count: filtered.length, filters: { status, priority } });
  res.json({ tasks: filtered, total: filtered.length });
});

// GET /api/tasks/stats — task statistics
app.get('/api/tasks/stats', (req, res) => {
  const stats = {
    total: tasks.length,
    todo: tasks.filter(t => t.status === 'todo').length,
    inProgress: tasks.filter(t => t.status === 'in-progress').length,
    completed: tasks.filter(t => t.status === 'completed').length,
    byPriority: {
      high: tasks.filter(t => t.priority === 'high').length,
      medium: tasks.filter(t => t.priority === 'medium').length,
      low: tasks.filter(t => t.priority === 'low').length,
    },
  };
  logger.info('Stats fetched', stats);
  res.json({ stats });
});

// POST /api/tasks — create a new task
app.post('/api/tasks', (req, res) => {
  const { title, description, priority } = req.body;
  if (!title) {
    logger.warn('Task creation failed — missing title', { body: req.body });
    return res.status(400).json({ error: 'Title is required' });
  }
  const task = {
    id: uuidv4(),
    title,
    description: description || '',
    status: 'todo',
    priority: priority || 'medium',
    createdAt: new Date().toISOString(),
    completedAt: null,
  };
  tasks.push(task);
  logger.info('Task created', { taskId: task.id, title: task.title, priority: task.priority });
  res.status(201).json({ task });
});

// PUT /api/tasks/:id — update a task
app.put('/api/tasks/:id', (req, res) => {
  const { id } = req.params;
  const taskIndex = tasks.findIndex(t => t.id === id);
  if (taskIndex === -1) {
    logger.error('Task not found for update', { taskId: id });
    return res.status(404).json({ error: 'Task not found' });
  }
  const updates = req.body;
  if (updates.status === 'completed' && tasks[taskIndex].status !== 'completed') {
    updates.completedAt = new Date().toISOString();
  }
  tasks[taskIndex] = { ...tasks[taskIndex], ...updates };
  logger.info('Task updated', { taskId: id, updates: Object.keys(updates) });
  res.json({ task: tasks[taskIndex] });
});

// DELETE /api/tasks/:id — delete a task
app.delete('/api/tasks/:id', (req, res) => {
  const { id } = req.params;
  const taskIndex = tasks.findIndex(t => t.id === id);
  if (taskIndex === -1) {
    logger.error('Task not found for deletion', { taskId: id });
    return res.status(404).json({ error: 'Task not found' });
  }
  const deleted = tasks.splice(taskIndex, 1)[0];
  logger.info('Task deleted', { taskId: id, title: deleted.title });
  res.json({ message: 'Task deleted', task: deleted });
});

// GET /api/health — health check
app.get('/api/health', (req, res) => {
  const health = {
    status: 'healthy',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    memory: process.memoryUsage(),
    taskCount: tasks.length,
  };
  logger.info('Health check', { uptime: health.uptime });
  res.json(health);
});

// Serve frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Global error handler
app.use((err, req, res, next) => {
  logger.error('Unhandled error', { error: err.message, stack: err.stack, path: req.path });
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  logger.info(`TaskFlow Planner running on port ${PORT}`, { env: process.env.NODE_ENV || 'development' });
  logger.info(`Dashboard: http://localhost:${PORT}`);
});
