// Task routes: defines JWT-protected /api/tasks endpoints and validation rules
const express = require('express');
const { body, param, query } = require('express-validator');
const {
  getTasks,
  createTask,
  getTaskById,
  updateTask,
  deleteTask,
} = require('../controllers/taskController');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

// Every route in this file requires a valid JWT token
router.use(protect);

// Validates that :id is a valid MongoDB ObjectId
const idRule = [
  param('id').isMongoId().withMessage('Invalid task ID'),
];

// Validates query parameters for GET /api/tasks
const listQueryRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('done')
    .optional()
    .isIn(['true', 'false'])
    .withMessage('Done filter must be true or false'),
  query('priority')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Priority filter must be low, medium, or high'),
];

// Validates request body when creating a task
const createTaskRules = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Task title is required')
    .isLength({ max: 120 })
    .withMessage('Title cannot exceed 120 characters'),
  body('description')
    .optional()
    .isString()
    .withMessage('Description must be text')
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),
  body('done')
    .optional()
    .isBoolean()
    .withMessage('Done must be true or false'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Priority must be low, medium, or high'),
  body('dueDate')
    .optional({ nullable: true, checkFalsy: true })
    .isISO8601()
    .withMessage('Due date must be a valid date'),
];

// Validates request body when updating a task (all fields are optional)
const updateTaskRules = [
  ...idRule,
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Task title cannot be empty')
    .isLength({ max: 120 })
    .withMessage('Title cannot exceed 120 characters'),
  body('description')
    .optional()
    .isString()
    .withMessage('Description must be text')
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),
  body('done')
    .optional()
    .isBoolean()
    .withMessage('Done must be true or false'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Priority must be low, medium, or high'),
  body('dueDate')
    .optional({ nullable: true, checkFalsy: true })
    .isISO8601()
    .withMessage('Due date must be a valid date'),
];

router.get('/', listQueryRules, validateRequest, getTasks);
router.post('/', createTaskRules, validateRequest, createTask);
router.get('/:id', idRule, validateRequest, getTaskById);
router.put('/:id', updateTaskRules, validateRequest, updateTask);
router.delete('/:id', idRule, validateRequest, deleteTask);

module.exports = router;
