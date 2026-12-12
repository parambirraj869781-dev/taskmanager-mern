// Task controller: handles CRUD operations scoped strictly to the logged-in user
const Task = require('../models/Task');

// Whitelist of allowed sort keys mapped to MongoDB sort objects
const SORT_OPTIONS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  dueDateAsc: { dueDate: 1, createdAt: -1 },
  dueDateDesc: { dueDate: -1, createdAt: -1 },
  titleAsc: { title: 1 },
  titleDesc: { title: -1 },
  '-createdAt': { createdAt: -1 },
  createdAt: { createdAt: 1 },
  dueDate: { dueDate: 1, createdAt: -1 },
  '-dueDate': { dueDate: -1, createdAt: -1 },
  title: { title: 1 },
  '-title': { title: -1 },
};

/**
 * Escapes special regex characters so user search text cannot break MongoDB queries.
 */
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Normalizes dueDate input: empty string or null clears the date, otherwise converts to Date.
 */
function parseDueDate(value) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  return new Date(value);
}

/**
 * GET /api/tasks
 * Lists the logged-in user's tasks with pagination, sorting, filtering, and title search.
 */
async function getTasks(req, res, next) {
  try {
    const {
      page = '1',
      limit = '10',
      done,
      priority,
      search,
      sort = 'newest',
    } = req.query;

    // 1. Always filter by the logged-in user's ID so users only see their own tasks
    const filter = { user: req.user._id };

    if (done === 'true') filter.done = true;
    if (done === 'false') filter.done = false;

    if (priority && ['low', 'medium', 'high'].includes(priority)) {
      filter.priority = priority;
    }

    if (typeof search === 'string' && search.trim()) {
      filter.title = {
        $regex: escapeRegex(search.trim()),
        $options: 'i', // Case-insensitive search
      };
    }

    // 2. Calculate safe pagination values
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
    const skip = (pageNum - 1) * limitNum;

    // 3. Query tasks and total count
    let tasks;
    let total;

    if (sort === 'priorityHigh' || sort === 'priorityLow') {
      // Map priority strings to numbers (high=3, medium=2, low=1) so sorting works logically
      const direction = sort === 'priorityHigh' ? -1 : 1;

      const [result] = await Task.aggregate([
        { $match: filter },
        {
          $addFields: {
            priorityRank: {
              $switch: {
                branches: [
                  { case: { $eq: ['$priority', 'high'] }, then: 3 },
                  { case: { $eq: ['$priority', 'medium'] }, then: 2 },
                ],
                default: 1,
              },
            },
          },
        },
        { $sort: { priorityRank: direction, createdAt: -1 } },
        {
          $facet: {
            tasks: [{ $skip: skip }, { $limit: limitNum }, { $project: { priorityRank: 0 } }],
            count: [{ $count: 'total' }],
          },
        },
      ]);

      tasks = result.tasks;
      total = result.count[0]?.total || 0;
    } else {
      const sortOrder = SORT_OPTIONS[sort] || SORT_OPTIONS.newest;

      [tasks, total] = await Promise.all([
        Task.find(filter).sort(sortOrder).skip(skip).limit(limitNum),
        Task.countDocuments(filter),
      ]);
    }

    return res.status(200).json({
      tasks,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(Math.ceil(total / limitNum), 1),
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/tasks
 * Creates a new task owned by the logged-in user.
 */
async function createTask(req, res, next) {
  try {
    const { title, description, done, priority, dueDate } = req.body;

    const task = await Task.create({
      title,
      description: description ?? '',
      done: done ?? false,
      priority: priority ?? 'medium',
      dueDate: parseDueDate(dueDate) ?? null,
      user: req.user._id, // Always take ownership from the verified JWT, never req.body
    });

    return res.status(201).json({ task });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/tasks/:id
 * Fetches a single task only if it belongs to the logged-in user.
 * Returns 404 both when a task does not exist AND when it belongs to another user,
 * so we never reveal that another user's task ID exists.
 */
async function getTaskById(req, res, next) {
  try {
    const task = await Task.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    return res.status(200).json({ task });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/tasks/:id
 * Updates an existing task owned by the logged-in user.
 * Returns 404 if the task does not exist or belongs to someone else.
 */
async function updateTask(req, res, next) {
  try {
    // Only allow updating safe task fields (never allow changing the owner)
    const updates = {};
    if (req.body.title !== undefined) updates.title = req.body.title;
    if (req.body.description !== undefined) updates.description = req.body.description;
    if (req.body.done !== undefined) updates.done = req.body.done;
    if (req.body.priority !== undefined) updates.priority = req.body.priority;
    if (req.body.dueDate !== undefined) updates.dueDate = parseDueDate(req.body.dueDate);

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      updates,
      { new: true, runValidators: true }
    );

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    return res.status(200).json({ task });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/tasks/:id
 * Deletes a task owned by the logged-in user.
 * Returns 404 if the task does not exist or belongs to someone else.
 */
async function deleteTask(req, res, next) {
  try {
    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    return res.status(200).json({
      message: 'Task deleted successfully',
      id: task._id,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getTasks,
  createTask,
  getTaskById,
  updateTask,
  deleteTask,
};
