// Seed script: creates a demo user and sample tasks so you can test the app right away
// Run with: npm run seed (from the /server folder)
const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const Task = require('../src/models/Task');

const DEMO_USER = {
  username: 'demo',
  password: 'Password123',
};

/**
 * Helper to create a Date offset by a number of days from today.
 */
function daysFromNow(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

async function seedDatabase() {
  try {
    await connectDB();

    // Find or create the demo user
    let user = await User.findOne({ username: DEMO_USER.username });
    if (!user) {
      user = await User.create(DEMO_USER);
      console.log(`Created demo user: ${DEMO_USER.username}`);
    } else {
      console.log(`Demo user "${DEMO_USER.username}" already exists. Refreshing sample tasks...`);
    }

    // Clear old tasks for the demo user so running seed twice doesn't create duplicates
    await Task.deleteMany({ user: user._id });

    const sampleTasks = [
      {
        title: 'Finish JWT authentication rewrite',
        description: 'Port Spring Security JWT login and register endpoints to Express.',
        done: true,
        priority: 'high',
        dueDate: daysFromNow(-1),
        user: user._id,
      },
      {
        title: 'Fix overdue task alert styling',
        description: 'Make sure overdue incomplete tasks show a red due-date badge.',
        done: false,
        priority: 'high',
        dueDate: daysFromNow(-2), // Intentionally overdue so you can see the red badge!
        user: user._id,
      },
      {
        title: 'Review MongoDB Atlas connection string',
        description: 'Whitelist Render IP addresses and test MONGO_URI before deploying.',
        done: false,
        priority: 'high',
        dueDate: daysFromNow(1),
        user: user._id,
      },
      {
        title: 'Prepare project walkthrough notes',
        description: 'Practice explaining MVC layers, JWT middleware, and React AuthContext.',
        done: false,
        priority: 'medium',
        dueDate: daysFromNow(3),
        user: user._id,
      },
      {
        title: 'Test mobile responsive layout',
        description: 'Check dashboard filters, task cards, and modal on small screen widths.',
        done: false,
        priority: 'medium',
        dueDate: daysFromNow(5),
        user: user._id,
      },
      {
        title: 'Write unit tests for Task CRUD',
        description: 'Verify pagination, filtering, and cross-user 404 isolation.',
        done: true,
        priority: 'medium',
        dueDate: daysFromNow(-3),
        user: user._id,
      },
      {
        title: 'Add dark mode color palette',
        description: 'Verify contrast for badges, cards, and inputs in both light and dark themes.',
        done: true,
        priority: 'low',
        dueDate: null,
        user: user._id,
      },
      {
        title: 'Take screenshots for README.md',
        description: 'Capture light mode, dark mode, and mobile views of the dashboard.',
        done: false,
        priority: 'low',
        dueDate: daysFromNow(7),
        user: user._id,
      },
    ];

    await Task.insertMany(sampleTasks);

    console.log(`Seeded ${sampleTasks.length} sample tasks for "${DEMO_USER.username}".`);
    console.log(`Login credentials -> username: ${DEMO_USER.username} | password: ${DEMO_USER.password}`);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

seedDatabase();
