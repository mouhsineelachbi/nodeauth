"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const users_1 = __importDefault(require("../models/users"));
const router = express_1.default.Router();
router.get('/', (req, res) => {
    res.render('index');
});
router.get('/login', (req, res) => {
    if (req.session && req.session.userId) {
        return res.redirect('/authors');
    }
    res.render('login');
});
router.post('/login', async (req, res) => {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    if (!email || password.length < 8) {
        return res.render('login', {
            errorMessage: "Invalid email or password.",
            email
        });
    }
    try {
        const user = await users_1.default.findOne({ email });
        if (!user || !(await bcryptjs_1.default.compare(password, user.passwordHash))) {
            return res.render('login', {
                errorMessage: "Invalid email or password.",
                email
            });
        }
        req.session.userId = user.id;
        req.session.user = { id: user.id, name: user.name, username: user.username, email: user.email };
        req.session.save(() => res.redirect('/authors'));
    }
    catch {
        res.render('login', {
            errorMessage: "Unable to sign in right now.",
            email
        });
    }
});
router.get('/signup', (req, res) => {
    if (req.session && req.session.userId) {
        return res.redirect('/authors');
    }
    res.render('signup');
});
router.post('/signup', async (req, res) => {
    const name = String(req.body.name || "").trim();
    const username = String(req.body.username || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const confirmPassword = String(req.body.confirmPassword || "");
    if (!name || !username || !email || password.length < 8 || password !== confirmPassword) {
        return res.render('signup', {
            errorMessage: "Complete all fields and use matching passwords with at least 8 characters.",
            name,
            username,
            email
        });
    }
    try {
        const existingUser = await users_1.default.findOne({ email });
        if (existingUser) {
            return res.render('signup', {
                errorMessage: "An account already exists with that email.",
                name,
                username,
                email
            });
        }
        const existingUsername = await users_1.default.findOne({ username });
        if (existingUsername) {
            return res.render('signup', {
                errorMessage: "That username is already in use.",
                name,
                username,
                email
            });
        }
        const user = await users_1.default.create({
            name,
            username,
            email,
            passwordHash: await bcryptjs_1.default.hash(password, 12)
        });
        req.session.userId = user.id;
        req.session.user = { id: user.id, name: user.name, username: user.username, email: user.email };
        req.session.save(() => res.redirect('/authors'));
    }
    catch {
        res.render('signup', {
            errorMessage: "Unable to create your account right now.",
            name,
            email
        });
    }
});
router.post('/logout', (req, res) => {
    req.session.destroy(() => res.redirect('/login'));
});
router.get('/profile', async (req, res) => {
    if (!req.session || !req.session.userId) {
        return res.redirect('/login');
    }
    try {
        const user = await users_1.default.findOne({ id: req.session.userId });
        if (!user)
            return res.redirect('/login');
        res.render('profile', { profile: user });
    }
    catch {
        res.redirect('/login');
    }
});
router.post('/profile', async (req, res) => {
    if (!req.session || !req.session.userId) {
        return res.redirect('/login');
    }
    const username = String(req.body.username || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const currentPassword = String(req.body.currentPassword || "");
    const newPassword = String(req.body.newPassword || "");
    const confirmPassword = String(req.body.confirmPassword || "");
    try {
        const user = await users_1.default.findOne({ id: req.session.userId });
        if (!user)
            return res.redirect('/login');
        if (!username || !email) {
            return res.render('profile', {
                profile: user,
                errorMessage: "Username and email are required."
            });
        }
        const usernameOwner = await users_1.default.findOne({ username });
        if (usernameOwner && String(usernameOwner.id) !== String(user.id)) {
            return res.render('profile', {
                profile: user,
                errorMessage: "That username is already in use."
            });
        }
        const emailOwner = await users_1.default.findOne({ email });
        if (emailOwner && String(emailOwner.id) !== String(user.id)) {
            return res.render('profile', {
                profile: user,
                errorMessage: "That email is already in use."
            });
        }
        if (newPassword || confirmPassword || currentPassword) {
            try {
                await user.changePassword(currentPassword, newPassword, confirmPassword);
            }
            catch (error) {
                return res.render('profile', {
                    profile: user,
                    errorMessage: error instanceof Error ? error.message : "Unable to change your password."
                });
            }
        }
        user.username = username;
        user.email = email;
        await user.save();
        req.session.user = { id: user.id, name: user.name, username: user.username, email: user.email };
        req.session.save(() => res.render('profile', {
            profile: user,
            successMessage: "Profile updated successfully."
        }));
    }
    catch {
        res.render('profile', {
            profile: req.session.user,
            errorMessage: "Unable to update your profile right now."
        });
    }
});
exports.default = router;
//# sourceMappingURL=index.js.map