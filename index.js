const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const session = require('express-session');
const operation_Routes = require('./routes/taskOps.js');
require('dotenv').config();

const app = express();

app.use(express.json());

// Session configuration ((if need))
app.use(session({
    secret: process.env.SESSION_SECRET || 'your-session-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 3600000 }
}));

// In-memory storage
const users = [{
    name: "Adam",
    password: bcrypt.hashSync("pass", 10)
}];
let refreshTokens = [];

// Token generator
function generateAccessToken(user) {
    return jwt.sign(user, process.env.ACCESS_TOKEN_SECRET || 'access-secret-key', { expiresIn: '15m' });
}

// Authentication middleware
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (token == null) {
        return res.sendStatus(401);
    }
    
    jwt.verify(token, process.env.ACCESS_TOKEN_SECRET || 'access-secret-key', (err, user) => {
        if (err) {
            return res.sendStatus(403);
        }
        req.user = user;
        next();
    });
}

// POST: Registeration
app.post('/customer/auth/register', async (req, res) => {
    try {
        const { name, password } = req.body;
        
        // Check if user already exists
        const existingUser = users.find(user => user.name === name);
        if (existingUser) {
            return res.status(400).json({ error: 'User already exists' });
        }
        
        const salt = await bcrypt.genSalt();
        const hashedPass = await bcrypt.hash(password, 10);
        const user = { name: name, password: hashedPass };
        users.push(user);
        
        console.log(`User registered: ${name}`);
        res.status(201).json({ message: 'User registered successfully.' });
    } catch (err) {
        console.error("Registration error: ", err);
        res.status(500).json({ error: 'Server side error.' });
    }
});

// POST: LOGIN 
app.post('/customer/auth/login', async (req, res) => {
    const user = users.find(user => user.name === req.body.name);
    if (user == null) {
        return res.status(404).json({ error: "Cannot find user." });
    }
    
    try {
        if (await bcrypt.compare(req.body.password, user.password)) {
            console.log('Login successful for user:', user.name);
            const payload = { name: user.name };
            const accessToken = generateAccessToken(payload);
            const refreshToken = jwt.sign(payload, process.env.REFRESH_TOKEN_SECRET || 'refresh-secret-key');
            refreshTokens.push(refreshToken);
            
            res.status(200).json({
                message: "Login and token generation success.",
                accessToken: accessToken,
                refreshToken: refreshToken
            });
        } else {
            res.status(400).json({ error: 'Invalid credentials' });
        }
    } catch (err) {
        console.error("Login error: ", err);
        res.status(500).json({ error: "Login error." });
    }
});

// POST: REFRESH TOKEN ENDPOINT
app.post('/customer/auth/token', (req, res) => {
    const refreshToken = req.body.token;
    if (refreshToken == null) return res.sendStatus(401);
    if (!refreshTokens.includes(refreshToken)) return res.sendStatus(403);
    
    jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET || 'refresh-secret-key', (err, user) => {
        if (err) return res.sendStatus(403);
        const accessToken = generateAccessToken({ name: user.name });
        res.json({ accessToken: accessToken });
    });
});

// POST: LOGOUT ENDPOINT
app.post('/customer/auth/logout', (req, res) => {
    const refreshToken = req.body.token;
    if (refreshToken) {
        const index = refreshTokens.indexOf(refreshToken);
        if (index !== -1) {
            refreshTokens.splice(index, 1);
        }
    }
    res.status(200).json({ message: "Logged out successfully" });
});

// Protected task routes
app.use("/task", authenticateToken, operation_Routes);

// Test route to check if server is running
app.get('/test', (req, res) => {
    res.json({ message: 'Server is running!' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));