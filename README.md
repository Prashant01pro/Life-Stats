# Life Stats Tracker 📊

A comprehensive full-stack life tracking dashboard inspired by gamification principles. Track your habits, monitor your mood, and visualize your progress with beautiful charts and analytics.

![Life Stats Tracker](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## ✨ Features

- **Habit Tracking**: Create and track daily habits with a visual grid
- **Mood Monitoring**: Track your daily mood with interactive charts
- **Analytics Dashboard**: View your consistency, completion rates, and streaks
- **Gamification**: Earn XP and level up as you complete tasks
- **Monthly Overview**: Navigate through different months to see historical data
- **Responsive Design**: Beautiful UI that works on desktop and mobile
- **Real-time Updates**: Data syncs instantly with the backend

## 🚀 Tech Stack

### Frontend
- **HTML5** - Semantic markup
- **CSS3** - Modern styling with animations and gradients
- **JavaScript** - Vanilla JS for interactivity
- **Chart.js** - Beautiful data visualizations

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web application framework
- **MongoDB** - NoSQL database
- **Mongoose** - MongoDB object modeling

## 📋 Prerequisites

Before you begin, ensure you have the following installed:
- **Node.js** (v14 or higher)
- **MongoDB** (v4.4 or higher)
- **npm** or **yarn**

## 🛠️ Installation

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd life-stats-tracker
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up MongoDB

Make sure MongoDB is running on your local machine:

```bash
# On macOS (with Homebrew)
brew services start mongodb-community

# On Linux
sudo systemctl start mongod

# On Windows
net start MongoDB
```

Alternatively, you can use **MongoDB Atlas** (cloud):
1. Create a free account at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
2. Create a cluster and get your connection string
3. Update the `.env` file with your connection string

### 4. Configure Environment Variables

The `.env` file is already created with default values:

```env
MONGODB_URI=mongodb://localhost:27017/life-tracker
PORT=3000
NODE_ENV=development
```

Update `MONGODB_URI` if you're using MongoDB Atlas or a different configuration.

### 5. Seed the Database (Optional)

To populate the database with sample data for testing:

```bash
npm run seed
```

This will create:
- 5 sample habits (Exercise, Meditation, Read, Journal, Drink Water)
- Tracker data for the current month
- Mood entries for the current month

## 🎯 Running the Application

### Start the Backend Server

```bash
npm start
```

The server will start on `http://localhost:3000`

For development with auto-reload:

```bash
npm run dev
```

### Access the Application

Open your browser and navigate to:

```
http://localhost:3000
```

The frontend files (index.html, styles.css, app.js) are served from the root directory.

## 📁 Project Structure

```
life-stats-tracker/
├── index.html          # Main HTML file
├── styles.css          # CSS styles with custom design
├── app.js             # Frontend JavaScript
├── server.js          # Express server and API routes
├── seed.js            # Database seeding script
├── package.json       # Node.js dependencies
├── .env              # Environment variables
└── README.md         # This file
```

## 🔌 API Endpoints

### Habits
- `GET /api/habits?userId={userId}` - Get all habits for a user
- `POST /api/habits` - Create a new habit
- `PUT /api/habits/:id` - Update a habit
- `DELETE /api/habits/:id` - Delete a habit

### Tracker
- `GET /api/tracker?userId={userId}&month={month}&year={year}` - Get tracker data
- `POST /api/tracker` - Update tracker status

### Mood
- `GET /api/mood?userId={userId}&month={month}&year={year}` - Get mood data
- `POST /api/mood` - Save mood entry

### Stats
- `GET /api/stats?userId={userId}` - Get user statistics

## 🎨 Design Features

### Color Scheme
- Primary: `#6B9FD8` (Blue)
- Secondary: `#FF9FB7` (Pink)
- Success: `#8CD47E` (Green)
- Warning: `#FFD56B` (Yellow)
- Danger: `#FF6B6B` (Red)

### Typography
- Headings: **Libre Baskerville** (serif)
- Body: **DM Sans** (sans-serif)

### Key UI Elements
- Smooth animations and transitions
- Gradient accents
- Card-based layout
- Interactive hover effects
- Responsive grid system

## 🔧 Configuration

### Changing the Port

Edit the `.env` file:

```env
PORT=4000
```

### Using MongoDB Atlas

1. Get your connection string from MongoDB Atlas
2. Update `.env`:

```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/life-tracker
```

## 📊 Database Schema

### Habit
```javascript
{
  userId: String,
  name: String,
  color: String,
  createdAt: Date,
  isActive: Boolean
}
```

### Tracker
```javascript
{
  userId: String,
  habitId: ObjectId,
  day: Number,
  month: Number,
  year: Number,
  status: String, // 'none', 'complete', 'partial', 'skip'
  createdAt: Date
}
```

### Mood
```javascript
{
  userId: String,
  date: Date,
  mood: Number, // 1-10
  notes: String,
  createdAt: Date
}
```

### UserStats
```javascript
{
  userId: String,
  habitStreak: Number,
  tasksDone: Number,
  xpEarned: Number,
  level: Number,
  lastUpdated: Date
}
```

## 🚢 Deployment

### Deploy to Heroku

1. Create a Heroku account
2. Install Heroku CLI
3. Create a new app:

```bash
heroku create your-app-name
```

4. Add MongoDB Atlas add-on or use your own MongoDB connection

5. Set environment variables:

```bash
heroku config:set MONGODB_URI=your_mongodb_uri
```

6. Deploy:

```bash
git push heroku main
```

### Deploy to Vercel (Frontend + Serverless)

1. Install Vercel CLI: `npm i -g vercel`
2. Run `vercel` in your project directory
3. Follow the prompts

### Deploy to Railway

1. Connect your GitHub repository
2. Add environment variables
3. Deploy with one click

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📝 License

This project is licensed under the MIT License.

## 🐛 Troubleshooting

### MongoDB Connection Issues

**Problem**: Cannot connect to MongoDB
**Solution**: 
- Ensure MongoDB is running: `mongo --version`
- Check connection string in `.env`
- For Atlas, ensure IP is whitelisted

### Port Already in Use

**Problem**: Error: Port 3000 is already in use
**Solution**: 
- Change port in `.env` file
- Or kill the process: `lsof -ti:3000 | xargs kill`

### CORS Errors

**Problem**: CORS policy blocking requests
**Solution**: 
- Ensure CORS is enabled in `server.js`
- Check that API_URL in `app.js` matches your backend URL

## 🎯 Future Enhancements

- [ ] User authentication and registration
- [ ] Social features (share progress, compete with friends)
- [ ] Custom themes and color schemes
- [ ] Mobile app (React Native)
- [ ] Data export (CSV, PDF reports)
- [ ] Habit templates and recommendations
- [ ] Integration with fitness trackers
- [ ] Reminder notifications
- [ ] Dark mode
- [ ] Multi-language support

## 💡 Tips for Usage

1. **Start Small**: Begin with 2-3 habits and gradually add more
2. **Be Consistent**: Check in daily for best results
3. **Track Your Mood**: Understanding patterns can help improve well-being
4. **Celebrate Wins**: Watch your streak grow and level up!
5. **Review Monthly**: Use the month selector to see your progress over time

## 📞 Support

If you encounter any issues or have questions, please open an issue on GitHub.

---

Made with ❤️ by Claude | Happy Tracking! 🚀
