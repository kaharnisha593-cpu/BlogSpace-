const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Blog = require('../models/Blog');
const auth = require('../middleware/authMiddleware');

const router = express.Router();

function publicUser(user) {
    return {
        id: user._id,
        name: user.name,
        email: user.email,
        bio: user.bio,
        avatar: user.avatar,
        role: user.role
    };
}

// REGISTER
router.post('/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: 'All fields are required'
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: 'Password must be at least 6 characters'
            });
        }

        const cleanEmail = email.toLowerCase().trim();

        if (await User.findOne({ email: cleanEmail })) {
            return res.status(409).json({
                message: 'Email already registered'
            });
        }

        const isAdmin =
            process.env.ADMIN_EMAIL &&
            cleanEmail === process.env.ADMIN_EMAIL.toLowerCase().trim();

        const user = await User.create({
            name,
            email: cleanEmail,
            password: await bcrypt.hash(password, 10),
            role: isAdmin ? 'admin' : 'user'
        });

        res.status(201).json({
            message: 'Registration successful',
            user: publicUser(user)
        });

    } catch (error) {
        res.status(500).json({
            message: 'Registration failed'
        });
    }
});

// LOGIN
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (!user || !await bcrypt.compare(password, user.password)) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        const token = jwt.sign(
            {
                id: user._id.toString(),
                name: user.name,
                email: user.email,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        res.json({
            message: 'Login successful',
            token,
            user: publicUser(user)
        });

    } catch (error) {
        res.status(500).json({
            message: 'Login failed'
        });
    }
});

// CURRENT USER
router.get('/me', auth, async (req, res) => {
    const user = await User.findById(req.user.id).select('-password');

    if (!user) {
        return res.status(404).json({
            message: 'User not found'
        });
    }

    res.json(publicUser(user));
});

// UPDATE PROFILE
router.put('/profile', auth, async (req, res) => {
    try {
        const { name, bio, avatar } = req.body;

        const update = {};

        if (name !== undefined) update.name = String(name).trim();
        if (bio !== undefined) update.bio = String(bio).slice(0, 500);
        if (avatar !== undefined) update.avatar = String(avatar).trim();

        const user = await User.findByIdAndUpdate(
            req.user.id,
            update,
            { new: true, runValidators: true }
        ).select('-password');

        res.json({
            message: 'Profile updated',
            user: publicUser(user)
        });

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

// PUBLIC USER PROFILE
router.get('/users/:id', async (req, res) => {
    try {
        const user = await User.findById(req.params.id)
            .select('name bio avatar createdAt');

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        const blogs = await Blog.find({
            author: user._id
        }).sort({ createdAt: -1 });

        res.json({ user, blogs });

    } catch (error) {
        res.status(400).json({
            message: 'Invalid user ID'
        });
    }
});

// GET BOOKMARKS
router.get('/bookmarks', auth, async (req, res) => {
    const user = await User.findById(req.user.id)
        .populate({
            path: 'bookmarks',
            populate: {
                path: 'author',
                select: 'name avatar'
            }
        });

    res.json(user.bookmarks || []);
});

// ADD OR REMOVE BOOKMARK
router.post('/bookmarks/:blogId', auth, async (req, res) => {
    const user = await User.findById(req.user.id);
    const id = req.params.blogId;

    const exists = user.bookmarks.some(
        item => item.toString() === id
    );

    if (exists) {
        user.bookmarks = user.bookmarks.filter(
            item => item.toString() !== id
        );
    } else {
        if (!await Blog.exists({ _id: id })) {
            return res.status(404).json({
                message: 'Blog not found'
            });
        }

        user.bookmarks.push(id);
    }

    await user.save();

    res.json({
        bookmarked: !exists,
        message: exists ? 'Bookmark removed' : 'Blog bookmarked'
    });
});

module.exports = router;