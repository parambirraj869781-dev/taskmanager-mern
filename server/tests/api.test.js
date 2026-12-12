// Automated API tests using Jest, Supertest, and an in-memory MongoDB database
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

// Provide a test JWT secret before loading the Express app
process.env.JWT_SECRET = 'test-jwt-secret-key';
process.env.NODE_ENV = 'test';

const app = require('../src/app');
const User = require('../src/models/User');
const Task = require('../src/models/Task');

let mongoServer;

// Helper: registers a user through the API and returns their token + user object
async function registerUser(username, password = 'Password123') {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ username, password });
  return res.body;
}

// Start a fresh in-memory MongoDB before all tests run
beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

// Clear all documents after each test so tests never interfere with one another
afterEach(async () => {
  await Task.deleteMany({});
  await User.deleteMany({});
});

// Shut down MongoDB cleanly after all tests finish
afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongoServer.stop();
});

describe('Auth API (/api/auth)', () => {
  test('POST /api/auth/register creates a user and returns a JWT token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'alice', password: 'Password123' });

    expect(res.statusCode).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.username).toBe('alice');
    expect(res.body.user.password).toBeUndefined(); // Password must never be exposed
  });

  test('POST /api/auth/register rejects duplicate usernames with 409', async () => {
    await registerUser('alice');

    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'alice', password: 'AnotherPassword' });

    expect(res.statusCode).toBe(409);
    expect(res.body.message).toMatch(/already taken/i);
  });

  test('POST /api/auth/register rejects passwords longer than 72 bytes', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'alice', password: 'a'.repeat(73) });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('Password must be at most 72 bytes');
  });

  test('POST /api/auth/login succeeds with the right password', async () => {
    await registerUser('bob', 'Secret123');

    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'bob', password: 'Secret123' });

    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.username).toBe('bob');
  });

  test('POST /api/auth/login fails with 401 on a wrong password', async () => {
    await registerUser('bob', 'Secret123');

    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'bob', password: 'WrongPassword' });

    expect(res.statusCode).toBe(401);
    expect(res.body.message).toMatch(/invalid/i);
  });

  test('GET /api/auth/me returns the logged-in user when given a valid token', async () => {
    const { token } = await registerUser('carol');

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.user.username).toBe('carol');
  });

  test('GET /api/auth/me returns 401 when no token is provided', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.statusCode).toBe(401);
  });

  test('GET /api/auth/me returns 401 when an invalid token is provided', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer abc123');

    expect(res.statusCode).toBe(401);
    expect(res.body.message).toBe('Not authorized. Invalid token.');
  });
});

describe('Tasks API (/api/tasks)', () => {
  test('Accessing /api/tasks without a token returns 401', async () => {
    const res = await request(app).get('/api/tasks');

    expect(res.statusCode).toBe(401);
  });

  test('User can create, list, fetch, update, and delete their own task', async () => {
    const { token } = await registerUser('alice');

    // 1. Create a task
    const createRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Learn Express',
        description: 'Build a clean MVC REST API',
        priority: 'high',
        dueDate: '2026-12-31T00:00:00.000Z',
      });

    expect(createRes.statusCode).toBe(201);
    expect(createRes.body.task.title).toBe('Learn Express');
    expect(createRes.body.task.priority).toBe('high');
    expect(createRes.body.task.done).toBe(false);

    const taskId = createRes.body.task._id;

    // 2. List tasks
    const listRes = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${token}`);

    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.tasks).toHaveLength(1);
    expect(listRes.body.pagination.total).toBe(1);

    // 3. Get task by ID
    const getRes = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(getRes.statusCode).toBe(200);
    expect(getRes.body.task._id).toBe(taskId);

    // 4. Update task
    const updateRes = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Master Express', done: true });

    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.task.title).toBe('Master Express');
    expect(updateRes.body.task.done).toBe(true);

    // 5. Delete task
    const deleteRes = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(deleteRes.statusCode).toBe(200);

    // Confirm task no longer exists
    const afterDeleteRes = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(afterDeleteRes.statusCode).toBe(404);
  });

  test('GET /api/tasks supports filtering, searching, sorting, and pagination', async () => {
    const { token } = await registerUser('alice');

    const tasksToCreate = [
      { title: 'Alpha bug fix', priority: 'high', done: false },
      { title: 'Beta docs', priority: 'low', done: true },
      { title: 'Gamma bug review', priority: 'medium', done: false },
    ];

    for (const item of tasksToCreate) {
      await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${token}`)
        .send(item);
    }

    // Filter by done=false and search by "bug"
    const searchRes = await request(app)
      .get('/api/tasks?done=false&search=bug&sort=priorityHigh')
      .set('Authorization', `Bearer ${token}`);

    expect(searchRes.statusCode).toBe(200);
    expect(searchRes.body.tasks).toHaveLength(2);
    expect(searchRes.body.tasks[0].priority).toBe('high');
    expect(searchRes.body.tasks[1].priority).toBe('medium');

    // Pagination: limit=2, page=2 should return the remaining 1 task
    const pageRes = await request(app)
      .get('/api/tasks?page=2&limit=2')
      .set('Authorization', `Bearer ${token}`);

    expect(pageRes.statusCode).toBe(200);
    expect(pageRes.body.tasks).toHaveLength(1);
    expect(pageRes.body.pagination.total).toBe(3);
    expect(pageRes.body.pagination.totalPages).toBe(2);
  });

  test('GET /api/tasks ignores repeated search parameters', async () => {
    const { token } = await registerUser('alice');

    const res = await request(app)
      .get('/api/tasks?search=a&search=b')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
  });

  test('User B cannot read, update, or delete User A’s task (returns 404)', async () => {
    const userA = await registerUser('userA');
    const userB = await registerUser('userB');

    // User A creates a private task
    const createRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ title: 'User A private task' });

    const taskId = createRes.body.task._id;

    // User B tries to read User A's task -> 404
    const readRes = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    expect(readRes.statusCode).toBe(404);

    // User B tries to update User A's task -> 404
    const updateRes = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${userB.token}`)
      .send({ title: 'Hacked title' });
    expect(updateRes.statusCode).toBe(404);

    // User B tries to delete User A's task -> 404
    const deleteRes = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    expect(deleteRes.statusCode).toBe(404);

    // User B's task list should be empty
    const listRes = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${userB.token}`);
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.tasks).toHaveLength(0);
  });
});
