import express, { Request, Response } from "express";
import bcrypt from "bcryptjs";
import Users from "../models/users";
import Authors from "../models/authors";
import BookTypes from "../models/bookTypes";
import path from "node:path";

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

function sendSpa(req: Request, res: Response) {
    res.sendFile(path.join(process.cwd(), "client", "dist", "client", "browser", "index.html"));
}

router.get('/api/session', (req: Request, res: Response)=>{
    const user = req.session && (req.session as any).user
        ? (req.session as any).user
        : null;
    res.json({
        authenticated: Boolean((req.session as any).userId),
        user,
        isAdmin: Boolean((req.session as any).isAdmin)
    });
})

router.post('/api/login', async (req: Request, res: Response)=>{
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    if (!email || password.length < 8) {
        return res.status(400).json({ error: "Invalid email or password." });
    }
    try {
        const user = await Users.findOne({ email });
        if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
            return res.status(401).json({ error: "Invalid email or password." });
        }
        if (user.blocked) {
            return res.status(403).json({ error: "This account has been blocked." });
        }
        (req.session as any).userId = user.id;
        (req.session as any).user = { id: user.id, name: user.name, username: user.username, email: user.email, avatarUrl: user.avatarUrl, timezone: user.timezone, blocked: user.blocked };
        (req.session as any).isAdmin = isAdminUser(user);
        req.session.save(() => res.json({
            user: (req.session as any).user,
            isAdmin: (req.session as any).isAdmin
        }));
    } catch {
        res.status(500).json({ error: "Unable to sign in right now." });
    }
})

router.post('/api/signup', async (req: Request, res: Response)=>{
    const name = String(req.body.name || "").trim();
    const username = String(req.body.username || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const confirmPassword = String(req.body.confirmPassword || "");
    if (!name || !username || !email || password.length < 8 || password !== confirmPassword) {
        return res.status(400).json({ error: "Complete all fields and use matching passwords with at least 8 characters." });
    }
    try {
        if (await Users.findOne({ email })) {
            return res.status(409).json({ error: "An account already exists with that email." });
        }
        if (await Users.findOne({ username })) {
            return res.status(409).json({ error: "That username is already in use." });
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
        req.session.save(() => res.status(201).json({
            user: (req.session as any).user,
            isAdmin: (req.session as any).isAdmin
        }));
    } catch {
        res.status(500).json({ error: "Unable to create your account right now." });
    }
})

router.post('/api/logout', (req: Request, res: Response)=>{
    req.session.destroy(() => res.json({ authenticated: false }));
})

router.delete('/api/account', async (req: Request, res: Response)=>{
    if (!req.session || !(req.session as any).userId) {
        return res.status(401).json({ error: "Authentication required." });
    }
    try {
        const user = await Users.findOne({ id: (req.session as any).userId });
        if (!user) {
            return req.session.destroy(() => res.status(404).json({ error: "Account not found." }));
        }
        await user.remove();
        req.session.destroy(() => res.json({ deleted: true }));
    } catch {
        res.status(500).json({ error: "Unable to delete account." });
    }
})

router.get('/api/authors', async (req: Request, res: Response)=>{
    if (!req.session || !(req.session as any).userId) {
        return res.status(401).json({ error: "Authentication required." });
    }
    try {
        const name = typeof req.query.name === "string" ? req.query.name : "";
        const searchOptions: any = { ownerId: (req.session as any).userId };
        if (name) searchOptions.name = new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        const authors = await Authors.find(searchOptions);
        const configuredTypes = await BookTypes.find().catch(() => []);
        res.json({
            authors,
            bookTypes: configuredTypes.map((bookType) => bookType.name)
        });
    } catch {
        res.status(500).json({ error: "Unable to load authors." });
    }
})

router.post('/api/authors', async (req: Request, res: Response)=>{
    if (!req.session || !(req.session as any).userId) {
        return res.status(401).json({ error: "Authentication required." });
    }
    const name = String(req.body.name || "").trim();
    if (!name) return res.status(400).json({ error: "Author name is required." });
    const rawBooks = Array.isArray(req.body.books) ? req.body.books : [];
    const books = rawBooks
        .map((book: any) => ({
            name: String(book.name || "").trim(),
            number: String(book.number || "").trim(),
            type: String(book.type || "").trim(),
            publicationDate: String(book.publicationDate || "").trim(),
            coverImageUrl: String(book.coverImageUrl || "").trim(),
        }))
        .filter((book: any) => book.name || book.number);
    if (books.some((book: any) =>
        !book.name || !/^\d+$/.test(book.number) || Number(book.number) < 1
    )) {
        return res.status(400).json({ error: "Every book must have a name and number." });
    }
    try {
        const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const existing = await Authors.findOne({
            ownerId: (req.session as any).userId,
            name: new RegExp(`^${escapedName}$`, "i"),
        });
        if (existing) return res.status(409).json({ error: "You already have an author with that name." });
        await new Authors({
            name,
            ownerId: (req.session as any).userId,
            books,
        }).save();
        res.status(201).json({ success: true });
    } catch {
        res.status(500).json({ error: "Unable to create author." });
    }
})

router.get('/api/profile', async (req: Request, res: Response)=>{
    if (!req.session || !(req.session as any).userId) {
        return res.status(401).json({ error: "Authentication required." });
    }
    try {
        const user = await Users.findOne({ id: (req.session as any).userId });
        if (!user) return res.status(404).json({ error: "Profile not found." });
        res.json({ profile: user, timezones: getSupportedTimezones() });
    } catch {
        res.status(500).json({ error: "Unable to load profile." });
    }
})

router.post('/api/profile', async (req: Request, res: Response)=>{
    if (!req.session || !(req.session as any).userId) {
        return res.status(401).json({ error: "Authentication required." });
    }
    const username = String(req.body.username || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const avatarUrl = String(req.body.avatarUrl || "").trim();
    const timezone = String(req.body.timezone || "UTC").trim();
    if (!username || !email) {
        return res.status(400).json({ error: "Username and email are required." });
    }
    try {
        const user = await Users.findOne({ id: (req.session as any).userId });
        if (!user) return res.status(404).json({ error: "Profile not found." });
        const usernameOwner = await Users.findOne({ username });
        if (usernameOwner && String(usernameOwner.id) !== String(user.id)) {
            return res.status(409).json({ error: "That username is already in use." });
        }
        const emailOwner = await Users.findOne({ email });
        if (emailOwner && String(emailOwner.id) !== String(user.id)) {
            return res.status(409).json({ error: "That email is already in use." });
        }
        user.username = username;
        user.email = email;
        user.avatarUrl = avatarUrl;
        user.timezone = timezone;
        await user.save();
        (req.session as any).user = { id: user.id, name: user.name, username: user.username, email: user.email, avatarUrl: user.avatarUrl, timezone: user.timezone, blocked: user.blocked };
        res.json({ profile: user });
    } catch {
        res.status(500).json({ error: "Unable to update profile." });
    }
})

router.get('/api/admin', async (req: Request, res: Response)=>{
    if (!req.session || !(req.session as any).userId) {
        return res.status(401).json({ error: "Authentication required." });
    }
    if (!(req.session as any).isAdmin) {
        return res.status(403).json({ error: "Administrator access required." });
    }
    try {
        const [users, authors, bookTypes] = await Promise.all([
            Users.find(),
            Authors.find(),
            BookTypes.find(),
        ]);
        const books = authors.flatMap((author) =>
            (author.books || []).map((book, bookIndex) => ({
                ...book,
                authorName: author.name,
                authorId: String(author.id),
                bookIndex,
            }))
        );
        const adminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
        res.json({
            users: users.map((user) => ({
                ...user,
                isAdmin: Boolean(adminEmail && user.email.toLowerCase() === adminEmail),
            })),
            authors,
            books,
            bookTypes,
        });
    } catch {
        res.status(500).json({ error: "Unable to load administration data." });
    }
})

router.get('/', (req: Request, res: Response)=>{
    sendSpa(req, res);
})

router.get('/login', (req: Request, res: Response)=>{
    if (req.session && (req.session as any).userId) {
        return res.redirect('/authors');
    }
    sendSpa(req, res);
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
    sendSpa(req, res);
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
        sendSpa(req, res);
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