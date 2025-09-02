if (process.env.NODE_ENV !== 'Production') {
    require('dotenv').config();
}

const express = require('express');
const mongoose = require('mongoose');
const app = express();
const path = require('path');
const methodOverride = require('method-override');
const ejsMate = require('ejs-mate');
const listroute = require('./routes/listing');
const reviewroute = require('./routes/review');
const session = require('express-session');
const flash = require('connect-flash');
const passport = require('passport');
const User = require('./models/user.js');
const LocalStrategy = require('passport-local');
const userRoute = require('./routes/user.js');

app.engine('ejs', ejsMate);
app.use(methodOverride('_method'));
app.use(express.urlencoded({ extended: true }));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));

const sessionOptions = {
    secret: 'mysecretcode',
    resave: false,
    saveUninitialized: true,
    cookie: {
        expires: Date.now() + 1000 * 60 * 60 * 24 * 3, // 3 days in milliseconds
        maxAge: 1000 * 60 * 60 * 24 * 3,
        httpOnly: true
    }
};
app.use(session(sessionOptions));
app.use(flash());

main().then(() => {
    console.log('Connected to the Database');
}).catch((err) => {
    console.log(err);
});

async function main() {
    await mongoose.connect('mongodb://127.0.0.1:27017/wanderlust');
}

app.listen(8080, () => {
    console.log('App is Listening at port 8080');
});

app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

// Middleware to set local variables accessible in all views
app.use((req, res, next) => {
    res.locals.success = req.flash('success');
    res.locals.error = req.flash('error');
    res.locals.curruser = req.user;
    next();
});

// User Routes
app.use('/', userRoute);

// Listing Routes
app.use('/listings', listroute);

// Review Routes
app.use('/listings/:id/review', reviewroute);

// Catch-all for undefined routes (404 handler)
app.all('*', (req, res, next) => {
    // Option 1: Pass an error to the error handling middleware
    const err = new Error('Page Not Found');
    err.status = 404;
    next(err);

    // --- OR ---
    // Option 2: Directly render error page with error message (comment out if using Option 1)
    // res.status(404).render('listings/error.ejs', { err: 'Page Not Found' });
});

// Global error-handling middleware
app.use((err, req, res, next) => {
    const { status = 500, message = 'Something went wrong!' } = err;

    // Handle invalid ObjectId errors
    if (err.kind === 'ObjectId') {
        return res.status(400).send('Invalid URL');
    }

    res.status(status).render('listings/error.ejs', { err: message });
});
