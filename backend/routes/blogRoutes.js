const express = require('express');
const mongoose = require('mongoose');

const Blog = require('../models/Blog');
const User = require('../models/User');

const auth = require('../middleware/authMiddleware');
const admin = require('../middleware/adminMiddleware');

const router = express.Router();

// GET ALL BLOGS
router.get('/', async (req, res) => {
    try {
        const blogs = await Blog.find()
            .populate('author', 'name avatar')
            .populate('comments.user', 'name avatar')
            .sort({ createdAt: -1 });

        res.json(blogs);

    } catch (error) {
        res.status(500).json({
            message: 'Unable to fetch blogs'
        });
    }
});

// TRENDING BLOGS
router.get('/trending', async (req, res) => {
    try {
        const blogs = await Blog.find()
            .populate('author', 'name avatar')
            .sort({
                views: -1,
                likes: -1,
                createdAt: -1
            })
            .limit(12);

        res.json(blogs);

    } catch (error) {
        res.status(500).json({
            message: 'Unable to fetch trending blogs'
        });
    }
});

// GET SINGLE BLOG AND COUNT VIEW
router.get('/:id', async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: 'Invalid blog ID'
            });
        }

        const blog = await Blog.findByIdAndUpdate(
            req.params.id,
            { $inc: { views: 1 } },
            { new: true }
        )
        .populate('author', 'name avatar')
        .populate('comments.user', 'name avatar');

        if (!blog) {
            return res.status(404).json({
                message: 'Blog not found'
            });
        }

        res.json(blog);

    } catch (error) {
        res.status(500).json({
            message: 'Unable to fetch blog'
        });
    }
});

// CREATE BLOG
router.post('/', auth, async (req, res) => {
    try {
        const {
            title,
            description,
            content,
            image,
            category
        } = req.body;

        if (!title || !description || !content) {
            return res.status(400).json({
                message: 'Title, description and content are required'
            });
        }

        const blog = await Blog.create({
            title,
            description,
            content,
            image,
            category,
            author: req.user.id
        });

        res.status(201).json({
            message: 'Blog created successfully',
            blog
        });

    } catch (error) {
        res.status(500).json({
            message: 'Unable to create blog'
        });
    }
});

// EDIT BLOG
router.put('/:id', auth, async (req, res) => {
    try {
        const blog = await Blog.findById(req.params.id);

        if (!blog) {
            return res.status(404).json({
                message: 'Blog not found'
            });
        }

        if (
            blog.author.toString() !== req.user.id &&
            req.user.role !== 'admin'
        ) {
            return res.status(403).json({
                message: 'You cannot edit this blog'
            });
        }

        ['title', 'description', 'content', 'image', 'category']
            .forEach(key => {
                if (req.body[key] !== undefined) {
                    blog[key] = req.body[key];
                }
            });

        await blog.save();

        res.json({
            message: 'Blog updated',
            blog
        });

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

// DELETE BLOG
router.delete('/:id', auth, async (req, res) => {
    try {
        const blog = await Blog.findById(req.params.id);

        if (!blog) {
            return res.status(404).json({
                message: 'Blog not found'
            });
        }

        if (
            blog.author.toString() !== req.user.id &&
            req.user.role !== 'admin'
        ) {
            return res.status(403).json({
                message: 'You cannot delete this blog'
            });
        }

        await blog.deleteOne();

        await User.updateMany(
            { bookmarks: blog._id },
            { $pull: { bookmarks: blog._id } }
        );

        res.json({ message: 'Blog deleted' });

    } catch (error) {
        res.status(500).json({
            message: 'Unable to delete blog'
        });
    }
});

// LIKE / UNLIKE
router.post('/:id/like', auth, async (req, res) => {
    const blog = await Blog.findById(req.params.id);

    if (!blog) {
        return res.status(404).json({
            message: 'Blog not found'
        });
    }

    const liked = blog.likes.some(
        id => id.toString() === req.user.id
    );

    if (liked) {
        blog.likes = blog.likes.filter(
            id => id.toString() !== req.user.id
        );
    } else {
        blog.likes.push(req.user.id);
    }

    await blog.save();

    res.json({
        liked: !liked,
        likes: blog.likes.length
    });
});

// ADD COMMENT
router.post('/:id/comments', auth, async (req, res) => {
    const text = String(req.body.text || '').trim();

    if (!text) {
        return res.status(400).json({
            message: 'Comment cannot be empty'
        });
    }

    const blog = await Blog.findById(req.params.id);

    if (!blog) {
        return res.status(404).json({
            message: 'Blog not found'
        });
    }

    blog.comments.push({
        user: req.user.id,
        text
    });

    await blog.save();
    await blog.populate('comments.user', 'name avatar');

    res.status(201).json({
        message: 'Comment added',
        comments: blog.comments
    });
});

// DELETE COMMENT
router.delete('/:id/comments/:commentId', auth, async (req, res) => {
    const blog = await Blog.findById(req.params.id);

    if (!blog) {
        return res.status(404).json({
            message: 'Blog not found'
        });
    }

    const comment = blog.comments.id(req.params.commentId);

    if (!comment) {
        return res.status(404).json({
            message: 'Comment not found'
        });
    }

    if (
        comment.user.toString() !== req.user.id &&
        req.user.role !== 'admin'
    ) {
        return res.status(403).json({
            message: 'You cannot delete this comment'
        });
    }

    comment.deleteOne();
    await blog.save();

    res.json({ message: 'Comment deleted' });
});

// ADMIN SUMMARY
router.get('/admin/summary', auth, admin, async (req, res) => {
    const [users, blogs, comments] = await Promise.all([
        User.countDocuments(),
        Blog.countDocuments(),
        Blog.aggregate([
            { $project: { count: { $size: '$comments' } } },
            { $group: { _id: null, total: { $sum: '$count' } } }
        ])
    ]);

    res.json({
        users,
        blogs,
        comments: comments[0]?.total || 0
    });
});

// ADMIN USERS
router.get('/admin/users', auth, admin, async (req, res) => {
    const users = await User.find()
        .select('-password')
        .sort({ createdAt: -1 });

    res.json(users);
});

// ADMIN DELETE USER
router.delete('/admin/users/:id', auth, admin, async (req, res) => {
    if (req.params.id === req.user.id) {
        return res.status(400).json({
            message: 'You cannot delete your own admin account'
        });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
        return res.status(404).json({
            message: 'User not found'
        });
    }

    await User.findByIdAndDelete(req.params.id);
    await Blog.deleteMany({ author: req.params.id });

    res.json({
        message: 'User and their blogs deleted'
    });
});

module.exports = router;