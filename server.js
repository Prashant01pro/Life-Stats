const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
// app.use(express.static('public'));
app.use(express.static(path.join(__dirname, "public")));

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/life-tracker';

mongoose.connect(MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
    .then(() => console.log('✅ Connected to MongoDB'))
    .catch(err => console.error('❌ MongoDB connection error:', err));

// Schemas
const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true, index: true },
    password: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
});
const habitSchema = new mongoose.Schema({
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    color: { type: String, default: '#6B9FD8' },
    createdAt: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true }
});

const trackerSchema = new mongoose.Schema({
    userId: { type: String, required: true, index: true },
    habitId: { type: mongoose.Schema.Types.ObjectId, ref: 'Habit', required: true },
    day: { type: Number, required: true },
    month: { type: Number, required: true },
    year: { type: Number, required: true },
    status: { type: String, enum: ['none', 'complete', 'partial', 'skip'], default: 'none' },
    createdAt: { type: Date, default: Date.now }
});

const moodSchema = new mongoose.Schema({
    userId: { type: String, required: true, index: true },
    date: { type: Date, required: true },
    mood: { type: Number, required: true, min: 1, max: 10 },
    notes: { type: String },
    createdAt: { type: Date, default: Date.now }
});

const userStatsSchema = new mongoose.Schema({
    userId: { type: String, required: true, unique: true, index: true },
    habitStreak: { type: Number, default: 0 },
    tasksDone: { type: Number, default: 0 },
    xpEarned: { type: Number, default: 0 },
    level: { type: Number, default: 1 },
    lastUpdated: { type: Date, default: Date.now }
});

// Models
const Habit = mongoose.model('Habit', habitSchema);
const Tracker = mongoose.model('Tracker', trackerSchema);
const Mood = mongoose.model('Mood', moodSchema);
const UserStats = mongoose.model('UserStats', userStatsSchema);
const User = mongoose.model('User', userSchema);

// Auth Middleware
const auth = async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');

        if (!token) {
            throw new Error();
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_super_secret_jwt_key_here');
        const user = await User.findOne({ _id: decoded._id });

        if (!user) {
            throw new Error();
        }

        req.token = token;
        req.user = user;
        next();
    } catch (e) {
        res.status(401).send({ error: 'Please authenticate.' });
    }
};

// Create indexes
trackerSchema.index({ userId: 1, habitId: 1, day: 1, month: 1, year: 1 }, { unique: true });
moodSchema.index({ userId: 1, date: 1 }, { unique: true });

// Helper Functions
async function calculateStats(userId) {
    const stats = await UserStats.findOne({ userId }) || new UserStats({ userId });

    // Calculate habit streak
    const today = new Date();
    const trackerData = await Tracker.find({
        userId,
        year: today.getFullYear(),
        month: today.getMonth() + 1
    }).sort({ day: -1 });

    let streak = 0;
    const habits = await Habit.find({ userId, isActive: true });

    for (let i = 0; i < today.getDate(); i++) {
        const day = today.getDate() - i;
        const dayComplete = habits.every(habit => {
            return trackerData.some(t =>
                t.habitId.toString() === habit._id.toString() &&
                t.day === day &&
                t.status === 'complete'
            );
        });

        if (dayComplete && habits.length > 0) {
            streak++;
        } else {
            break;
        }
    }

    stats.habitStreak = streak;

    // Calculate tasks done this month
    const tasksThisMonth = await Tracker.countDocuments({
        userId,
        year: today.getFullYear(),
        month: today.getMonth() + 1,
        status: 'complete'
    });

    stats.tasksDone = tasksThisMonth;

    // Calculate XP
    stats.xpEarned = tasksThisMonth * 10 + streak * 50;

    // Calculate level
    stats.level = Math.floor(stats.xpEarned / 500) + 1;

    stats.lastUpdated = new Date();
    await stats.save();

    return stats;
}

async function getAvgMood(userId) {
    const today = new Date();
    const moods = await Mood.find({
        userId,
        date: {
            $gte: new Date(today.getFullYear(), today.getMonth(), 1),
            $lte: today
        }
    });

    if (moods.length === 0) return 0;

    const sum = moods.reduce((acc, m) => acc + m.mood, 0);
    return sum / moods.length;
}

// Routes

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date() });
});

// Auth Routes
app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, password } = req.body;

        const existingUser = await User.findOne({ username });
        if (existingUser) {
            return res.status(400).json({ error: 'Username already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 8);
        const user = new User({ username, password: hashedPassword });
        await user.save();

        const token = jwt.sign({ _id: user._id.toString() }, process.env.JWT_SECRET || 'your_super_secret_jwt_key_here');
        res.status(201).json({ user: { id: user._id, username: user.username }, token });
    } catch (error) {
        res.status(500).json({ error: 'Registration failed' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await User.findOne({ username });

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign({ _id: user._id.toString() }, process.env.JWT_SECRET || 'your_super_secret_jwt_key_here');
        res.json({ user: { id: user._id, username: user.username }, token });
    } catch (error) {
        res.status(500).json({ error: 'Login failed' });
    }
});

// Habits Routes
app.get('/api/habits', auth, async (req, res) => {
    try {
        const userId = req.user._id;

        const habits = await Habit.find({ userId, isActive: true }).sort({ createdAt: 1 });
        res.json(habits);
    } catch (error) {
        console.error('Error fetching habits:', error);
        res.status(500).json({ error: 'Failed to fetch habits' });
    }
});

app.post('/api/habits', auth, async (req, res) => {
    try {
        const { name, color } = req.body;
        const userId = req.user._id;

        if (!name) {
            return res.status(400).json({ error: 'name is required' });
        }

        const habit = new Habit({
            userId,
            name,
            color: color || '#6B9FD8'
        });

        await habit.save();
        res.status(201).json(habit);
    } catch (error) {
        console.error('Error creating habit:', error);
        res.status(500).json({ error: 'Failed to create habit' });
    }
});

app.put('/api/habits/:id', auth, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, color } = req.body;

        const updateData = {};
        if (name) updateData.name = name;
        if (color) updateData.color = color;

        const habit = await Habit.findByIdAndUpdate(
            id,
            updateData,
            { new: true }
        );

        if (!habit) {
            return res.status(404).json({ error: 'Habit not found' });
        }

        res.json(habit);
    } catch (error) {
        console.error('Error updating habit:', error);
        res.status(500).json({ error: 'Failed to update habit' });
    }
});

app.delete('/api/habits/:id', auth, async (req, res) => {
    try {
        const { id } = req.params;

        const habit = await Habit.findByIdAndUpdate(
            id,
            { isActive: false },
            { new: true }
        );

        if (!habit) {
            return res.status(404).json({ error: 'Habit not found' });
        }

        res.json({ message: 'Habit deleted successfully' });
    } catch (error) {
        console.error('Error deleting habit:', error);
        res.status(500).json({ error: 'Failed to delete habit' });
    }
});

// Tracker Routes
app.get('/api/tracker', auth, async (req, res) => {
    try {
        const { month, year } = req.query;
        const userId = req.user._id;

        if (!month || !year) {
            return res.status(400).json({ error: 'month and year are required' });
        }

        const trackerData = await Tracker.find({
            userId,
            month: parseInt(month),
            year: parseInt(year)
        });

        res.json(trackerData);
    } catch (error) {
        console.error('Error fetching tracker data:', error);
        res.status(500).json({ error: 'Failed to fetch tracker data' });
    }
});

app.post('/api/tracker', auth, async (req, res) => {
    try {
        const { habitId, day, month, year, status } = req.body;
        const userId = req.user._id;

        if (!habitId || !day || !month || !year) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const tracker = await Tracker.findOneAndUpdate(
            { userId, habitId, day, month, year },
            { status },
            { upsert: true, new: true }
        );

        // Update stats
        await calculateStats(userId);

        res.json(tracker);
    } catch (error) {
        console.error('Error updating tracker:', error);
        res.status(500).json({ error: 'Failed to update tracker' });
    }
});

// Mood Routes
app.get('/api/mood', auth, async (req, res) => {
    try {
        const { month, year } = req.query;
        const userId = req.user._id;

        const query = { userId };

        if (month && year) {
            const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
            const endDate = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59);
            query.date = { $gte: startDate, $lte: endDate };
        }

        const moods = await Mood.find(query).sort({ date: 1 });
        res.json(moods);
    } catch (error) {
        console.error('Error fetching mood data:', error);
        res.status(500).json({ error: 'Failed to fetch mood data' });
    }
});

app.post('/api/mood', auth, async (req, res) => {
    try {
        const { date, mood, notes } = req.body;
        const userId = req.user._id;

        if (!date || !mood) {
            return res.status(400).json({ error: 'date and mood are required' });
        }

        const moodDate = new Date(date);
        moodDate.setHours(0, 0, 0, 0);

        const moodEntry = await Mood.findOneAndUpdate(
            { userId, date: moodDate },
            { mood, notes },
            { upsert: true, new: true }
        );

        res.json(moodEntry);
    } catch (error) {
        console.error('Error saving mood:', error);
        res.status(500).json({ error: 'Failed to save mood' });
    }
});

// Stats Routes
app.get('/api/stats', auth, async (req, res) => {
    try {
        const userId = req.user._id;

        const stats = await calculateStats(userId);
        const avgMood = await getAvgMood(userId);

        res.json({
            habitStreak: stats.habitStreak,
            tasksDone: stats.tasksDone,
            xpEarned: stats.xpEarned,
            level: stats.level,
            avgMood
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ error: 'Failed to fetch stats' });
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 API available at http://localhost:${PORT}/api`);
});

module.exports = app;
