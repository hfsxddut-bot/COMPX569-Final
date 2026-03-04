// Load a .env file if one exists
require('dotenv').config()

const express = require("express");
const { engine } = require("express-handlebars"); 
const cookieParser = require("cookie-parser");
const session = require("express-session");
const path = require("path");

const app = express();

// Listen port will be loaded from .env file, or use 3000
const port = process.env.EXPRESS_PORT || 3000;

// Setup Handlebars
app.engine("handlebars", engine({
    defaultLayout: "main",
    helpers: {
        eq: (a, b) => a === b,
        or: (a, b) => a || b,
        not: (value) => !value
    }
}));

app.set("view engine", "handlebars");
app.set("views", path.join(__dirname, "views")); 

// Set up to read POSTed form data
app.use(express.urlencoded({ extended: true }));
app.use(express.json({}));

// Setup cookie-parser
app.use(cookieParser());

// Setup express-session
app.use(session({
    resave: true,
    saveUninitialized: true,
    secret: "COMPX569",
    cookie: { maxAge: 1000 * 60 * 60 } 
}));

app.use((req, res, next) => {
    res.locals.currentUser = req.session.username || null;
    next();
});

// Make the "public" folder available statically
app.use("/public", express.static(path.join(__dirname, "public")));

// TODO: Your app here

const account = require("./routes/account-routes.js");
const article = require("./routes/article-routes.js");   
const comment= require("./routes/comment-routes.js"); 

app.use("/", account);
app.use("/", article);
app.use("/", comment);


app.listen(port, function () {
    console.log(`Web final project listening on http://localhost:${port}/`);
});
