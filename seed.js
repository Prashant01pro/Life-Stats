const mongoose = require('mongoose');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/life-tracker';

mongoose.connect(MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
.then(() => {
    console.log('✅ Connected to MongoDB');
    seedDatabase();
})
.catch(err => {
    console.error('❌ MongoDB connection error:', err);
    process.exit(1);
});

// Schemas (simplified for seeding)
const habitSchema = new mongoose.Schema({
    userId: String,
    name: String,
    color: String,
    createdAt: Date,
    isActive: Boolean
});

const trackerSchema = new mongoose.Schema({
    userId: String,
    habitId: mongoose.Schema.Types.ObjectId,
    day: Number,
    month: Number,
    year: Number,
    status: String,
    createdAt: Date
});

const moodSchema = new mongoose.Schema({
    userId: String,
    date: Date,
    mood: Number,
    notes: String,
    createdAt: Date
});

const Habit = mongoose.model('Habit', habitSchema);
const Tracker = mongoose.model('Tracker', trackerSchema);
const Mood = mongoose.model('Mood', moodSchema);

async function seedDatabase() {
    try {
        console.log('🌱 Starting database seed...');
        
        // Clear existing data
        await Habit.deleteMany({});
        await Tracker.deleteMany({});
        await Mood.deleteMany({});
        console.log('🗑️  Cleared existing data');
        
        const userId = 'demo_user';
        const today = new Date();
        const currentMonth = today.getMonth() + 1;
        const currentYear = today.getFullYear();
        
        // Create sample habits
        const habitData = [
            { name: 'Exercise', color: '#6B9FD8' },
            { name: 'Meditation', color: '#FF9FB7' },
            { name: 'Read', color: '#8CD47E' },
            { name: 'Journal', color: '#FFD56B' },
            { name: 'Drink Water', color: '#A78BFA' }
        ];
        
        const habits = [];
        for (const data of habitData) {
            const habit = new Habit({
                userId,
                name: data.name,
                color: data.color,
                createdAt: new Date(),
                isActive: true
            });
            await habit.save();
            habits.push(habit);
            console.log(`✅ Created habit: ${data.name}`);
        }
        
        // Create tracker data for the current month
        console.log('📊 Creating tracker data...');
        const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
        const statusOptions = ['complete', 'partial', 'skip', 'none'];
        
        for (const habit of habits) {
            for (let day = 1; day <= Math.min(daysInMonth, today.getDate()); day++) {
                // Randomly assign status (bias towards complete for better demo)
                const random = Math.random();
                let status;
                if (random < 0.6) status = 'complete';
                else if (random < 0.75) status = 'partial';
                else if (random < 0.85) status = 'skip';
                else status = 'none';
                
                if (status !== 'none') {
                    const tracker = new Tracker({
                        userId,
                        habitId: habit._id,
                        day,
                        month: currentMonth,
                        year: currentYear,
                        status,
                        createdAt: new Date(currentYear, currentMonth - 1, day)
                    });
                    await tracker.save();
                }
            }
        }
        console.log('✅ Created tracker data');
        
        // Create mood data
        console.log('😊 Creating mood data...');
        for (let day = 1; day <= Math.min(daysInMonth, today.getDate()); day++) {
            const moodValue = Math.floor(Math.random() * 5) + 5; // Random mood between 5-10
            const mood = new Mood({
                userId,
                date: new Date(currentYear, currentMonth - 1, day),
                mood: moodValue,
                notes: '',
                createdAt: new Date(currentYear, currentMonth - 1, day)
            });
            await mood.save();
        }
        console.log('✅ Created mood data');
        
        console.log('\n🎉 Database seeded successfully!');
        console.log(`📝 Created ${habits.length} habits`);
        console.log(`📊 Created tracker data for current month`);
        console.log(`😊 Created ${Math.min(daysInMonth, today.getDate())} mood entries`);
        console.log(`\n👤 Demo user ID: ${userId}`);
        console.log('\n💡 You can now start the server with: npm start');
        
        process.exit(0);
    } catch (error) {
        console.error('❌ Error seeding database:', error);
        process.exit(1);
    }
}
