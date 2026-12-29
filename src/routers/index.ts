import express, { Request, Response } from "express";
import bcrypt from "bcryptjs";
import Users from "../models/users";

const router = express.Router();

function isAdminUser(user: { email?: string } | null | undefined) {
    const adminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    return Boolean(adminEmail && String(user?.email || "").trim().toLowerCase() === adminEmail);
}

function getSupportedTimezones() {
    return [
        "UTC",
        "America/New_York",
        "America/Chicago",
        "America/Denver",
        "America/Los_Angeles",
        "Europe/London",
        "Europe/Paris",
        "Africa/Casablanca",
        "Asia/Dubai",
        "Asia/Kolkata",
        "Asia/Singapore",
        "Asia/Tokyo",
        "Australia/Sydney",
    ];
}

router.get('/', (req: Request, res: Response)=>{
    res.render('index');
})

router.get('/login', (req: Request, res: Response)=>{
    if (req.session && (req.session as any).userId) {
        return res.redirect('/authors');
    }
    res.render('login');
})

router.post('/login', async (req: Request, res: Response)=>{
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!email || password.length < 8) {
        return res.render('login', {
            errorMessage: "Invalid email or password.",
            email
        });
    }

    try {
        const user = await Users.findOne({ email });
        if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
            return res.render('login', {
                errorMessage: "Invalid email or password.",
                email
            });
        }
        if (user.blocked) {
            return res.render('login', {
                errorMessage: "This account has been blocked.",
                email
            });
        }

        (req.session as any).userId = user.id;
        (req.session as any).user = { id: user.id, name: user.name, username: user.username, email: user.email, avatarUrl: user.avatarUrl, timezone: user.timezone, blocked: user.blocked };
        (req.session as any).isAdmin = isAdminUser(user);
        req.session.save(() => res.redirect('/authors'));
    } catch {
        res.render('login', {
            errorMessage: "Unable to sign in right now.",
            email
        });
    }
})

router.get('/signup', (req: Request, res: Response)=>{
    if (req.session && (req.session as any).userId) {
        return res.redirect('/authors');
    }
    res.render('signup');
})

router.post('/signup', async (req: Request, res: Response)=>{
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
        const existingUser = await Users.findOne({ email });
        if (existingUser) {
            return res.render('signup', {
                errorMessage: "An account already exists with that email.",
                name,
                username,
                email
            });
        }

        const existingUsername = await Users.findOne({ username });
        if (existingUsername) {
            return res.render('signup', {
                errorMessage: "That username is already in use.",
                name,
                username,
                email
            });
        }

        const user = await Users.create({
            name,
            username,
            email,
            passwordHash: await bcrypt.hash(password, 12)
        });

        (req.session as any).userId = user.id;
        (req.session as any).user = { id: user.id, name: user.name, username: user.username, email: user.email, avatarUrl: user.avatarUrl, timezone: user.timezone, blocked: false };
        (req.session as any).isAdmin = isAdminUser(user);
        req.session.save(() => res.redirect('/authors'));
    } catch {
        res.render('signup', {
            errorMessage: "Unable to create your account right now.",
            name,
            email
        });
    }
})

router.post('/logout', (req: Request, res: Response)=>{
    req.session.destroy(() => res.redirect('/login'));
})

router.get('/profile', async (req: Request, res: Response)=>{
    if (!req.session || !(req.session as any).userId) {
        return res.redirect('/login');
    }

    try {
        const user = await Users.findOne({ id: (req.session as any).userId });
        if (!user) return res.redirect('/login');
        res.render('profile', { profile: user, timezones: getSupportedTimezones() });
    } catch {
        res.redirect('/login');
    }
})

router.post('/profile', async (req: Request, res: Response)=>{
    if (!req.session || !(req.session as any).userId) {
        return res.redirect('/login');
    }

    const username = String(req.body.username || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const avatarUrl = String(req.body.avatarUrl || "").trim();
    const timezone = String(req.body.timezone || "UTC").trim();
    const currentPassword = String(req.body.currentPassword || "");
    const newPassword = String(req.body.newPassword || "");
    const confirmPassword = String(req.body.confirmPassword || "");

    try {
        const user = await Users.findOne({ id: (req.session as any).userId });
        if (!user) return res.redirect('/login');

        if (!username || !email) {
            return res.render('profile', {
                profile: user,
                timezones: getSupportedTimezones(),
                errorMessage: "Username and email are required."
            });
        }

        const usernameOwner = await Users.findOne({ username });
        if (usernameOwner && String(usernameOwner.id) !== String(user.id)) {
            return res.render('profile', {
                profile: user,
                timezones: getSupportedTimezones(),
                errorMessage: "That username is already in use."
            });
        }

        const emailOwner = await Users.findOne({ email });
        if (emailOwner && String(emailOwner.id) !== String(user.id)) {
            return res.render('profile', {
                profile: user,
                timezones: getSupportedTimezones(),
                errorMessage: "That email is already in use."
            });
        }

        if (newPassword || confirmPassword || currentPassword) {
            try {
                await user.changePassword(currentPassword, newPassword, confirmPassword);
            } catch (error) {
                return res.render('profile', {
                    profile: user,
                    timezones: getSupportedTimezones(),
                    errorMessage: error instanceof Error ? error.message : "Unable to change your password."
                });
            }
        }

        user.username = username;
        user.email = email;
        user.avatarUrl = avatarUrl;
        user.timezone = timezone;
        await user.save();
        (req.session as any).user = { id: user.id, name: user.name, username: user.username, email: user.email, avatarUrl: user.avatarUrl, timezone: user.timezone, blocked: user.blocked };
        (req.session as any).isAdmin = isAdminUser(user);
        req.session.save(() => res.render('profile', {
            profile: user,
            timezones: getSupportedTimezones(),
            successMessage: "Profile updated successfully."
        }));
    } catch {
        res.render('profile', {
            profile: (req.session as any).user,
            timezones: getSupportedTimezones(),
            errorMessage: "Unable to update your profile right now."
        });
    }
})

export default router;