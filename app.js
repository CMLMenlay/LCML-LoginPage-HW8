const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const { engine } = require('express-handlebars');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.engine('hbs', engine({
    extname: '.hbs',
    defaultLayout: 'main' 
}));
app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));

// Middleware setup
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(cookieParser(process.env.SECRET));

// Session configuration
app.use(session({
    secret: process.env.SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 1000 * 60 * 60 * 24, // 24 hours
        httpOnly: true
    }
}));

const users = {
    "admin": {
        username: "admin",
        password: "password123",
        fullName: "System Administrator",
        email: "admin@university.edu",
        bio: "Managing the campus network infrastructure."
    },
    "student_dev": {
        username: "student_dev",
        password: "dev_password",
        fullName: "Jane Developer",
        email: "jane.d@student.edu",
        bio: "Full-stack enthusiast and coffee drinker."
    }
};

// Flash message & Theme middleware
app.use((req, res, next) => {
    // Flash message
    if (req.session.error) {
        res.locals.error = req.session.error;
        req.session.error = null;
    }
    // Theme
    const currentTheme = req.signedCookies.theme || 'light';
    res.locals.theme = currentTheme;
    res.locals.user = req.session.user || null;
    
    next();
});

// Authentication Middleware
const requireAuth = (req, res, next) => {
    if (req.session.user) {
        next();
    } else {
        req.session.error = "Please log in to access your profile.";
        res.redirect('/login');
    }
};

app.get('/', (req, res) => {
    res.redirect('/profile');
});

// Login Page (GET) 
app.get('/login', (req, res) => {
    if (req.session.user) return res.redirect('/profile');
    res.render('login', { title: 'Login' });
});

// Login (POST)
app.get('/login', (req, res) => {
    res.render('login', { title: 'Login' });
});

app.post('/login', (req, res) => {
    const { username, password } = req.body;
    const user = users[username];

    if (user && user.password === password) {
        // Exclude password
        const { password: _, ...userData } = user;
        req.session.user = userData;
        res.redirect('/profile');
    } else {
        req.session.error = "Invalid username or password.";
        res.redirect('/login');
    }
});

// Logout 
app.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) console.error("Error destroying session:", err);
        // Clear session cookie
        res.clearCookie('connect.sid'); 
        res.redirect('/login');
    });
});

app.get('/profile', requireAuth, (req, res) => {
    res.render('profile', { 
        title: 'User Profile' 
    });
});

// heme Switch
app.get('/toggle-theme', (req, res) => {
    const currentTheme = req.signedCookies.theme || 'light';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    // Set signed, httpOnly cookie
    res.cookie('theme', newTheme, {
        maxAge: 1000 * 60 * 60 * 24 * 365, // 1 year
        httpOnly: true,
        signed: true
    });
    
    // Redirect back to where the user came from
    res.redirect(req.get('Referrer') || '/');
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});