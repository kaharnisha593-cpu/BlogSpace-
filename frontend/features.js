
/* =========================================
   BLOGSPACE - COMPLETE FEATURES.JS
========================================= */

const FEATURE_API = 'https://blogspace-ku81.onrender.com/api';

const featureToken = () => localStorage.getItem('blogToken');

const featureUser = () =>
    JSON.parse(localStorage.getItem('blogUser') || 'null');

const authHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${featureToken()}`
});

/* =========================================
   HELPER FUNCTIONS
========================================= */

function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[char]));
}

function card(blog) {
    return `
        <article class="feature-card">
            <img
                src="${esc(blog.image || 'https://placehold.co/600x300?text=BlogSpace')}"
                alt="${esc(blog.title)}"
                onerror="this.src='https://placehold.co/600x300?text=BlogSpace'"
            >
            <h3>
                <a href="post.html?id=${encodeURIComponent(blog._id)}">
                    ${esc(blog.title)}
                </a>
            </h3>
            <p>${esc(blog.description || '')}</p>
            <small>
                ♥ ${(blog.likes || []).length}
                · ${blog.views || 0} views
            </small>
        </article>
    `;
}

/* =========================================
   DARK MODE
========================================= */

function themeInit() {
    if (localStorage.getItem('blogTheme') === 'dark') {
        document.body.classList.add('dark-mode');
    }

    const toggle = document.getElementById('themeToggle');

    if (toggle) {
        toggle.onclick = () => {
            document.body.classList.toggle('dark-mode');

            localStorage.setItem(
                'blogTheme',
                document.body.classList.contains('dark-mode')
                    ? 'dark'
                    : 'light'
            );
        };
    }
}

/* =========================================
   PAGE INITIALIZATION
========================================= */

document.addEventListener('DOMContentLoaded', async () => {
    themeInit();

    const page = document.body.dataset.feature;

    if (!page) return;

    if (!featureToken()) {
        window.location.href = 'login.html';
        return;
    }

    if (page === 'profile') {
        await profilePage();
    }

    if (page === 'bookmarks') {
        await bookmarksPage();
    }

    if (page === 'admin') {
        await adminPage();
    }
});

/* =========================================
   PROFILE PAGE WITH IMAGE PREVIEW
========================================= */

async function profilePage() {
    const root = document.getElementById('featureRoot');

    try {
        const response = await fetch(`${FEATURE_API}/auth/me`, {
            headers: authHeaders()
        });

        const user = await response.json();

        if (!response.ok) {
            throw new Error(user.message || 'Unable to load profile');
        }

        root.innerHTML = `
            <h1>Your Profile</h1>

            <form id="profileForm" class="form-card">

                <div class="profile-image-preview">
                    <img
                        id="profilePreview"
                        alt="Profile picture"
                        style="display:none;"
                    >

                    <span id="noProfileImage">
                        Add your profile picture
                    </span>
                </div>

                <label for="pName">Name</label>
                <input
                    id="pName"
                    type="text"
                    value="${esc(user.name)}"
                    required
                >

                <label for="pBio">Bio</label>
                <textarea
                    id="pBio"
                    maxlength="500"
                    placeholder="Write something about yourself..."
                >${esc(user.bio || '')}</textarea>

                <label for="pAvatar">Profile image URL</label>
                <input
                    id="pAvatar"
                    type="text"
                    value="${esc(user.avatar || '')}"
                    placeholder="Paste your image URL or saved image data"
                >

                <button type="submit" class="submit-btn">
                    Save Profile
                </button>

                <p id="pMsg"></p>

            </form>

            <h2>Your Published Stories</h2>

            <div id="myStories">
                Loading your stories...
            </div>
        `;

        const avatarInput = document.getElementById('pAvatar');
        const preview = document.getElementById('profilePreview');
        const noImage = document.getElementById('noProfileImage');

        /* PROFILE IMAGE PREVIEW */

        function updatePreview() {
            const imageValue = avatarInput.value.trim();

            if (!imageValue) {
                preview.style.display = 'none';
                preview.removeAttribute('src');
                noImage.style.display = 'block';
                return;
            }

            preview.onload = () => {
                preview.style.display = 'block';
                noImage.style.display = 'none';
            };

            preview.onerror = () => {
                preview.style.display = 'none';
                noImage.style.display = 'block';
            };

            preview.src = imageValue;
        }

        // Display already saved image
        updatePreview();

        // Update preview when image value changes
        avatarInput.addEventListener('input', updatePreview);

        /* SAVE PROFILE */

        document.getElementById('profileForm').addEventListener(
            'submit',
            async event => {
                event.preventDefault();

                const message = document.getElementById('pMsg');
                const saveButton = event.currentTarget.querySelector('button');

                saveButton.disabled = true;
                saveButton.textContent = 'Saving...';

                try {
                    const updateResponse = await fetch(
                        `${FEATURE_API}/auth/profile`,
                        {
                            method: 'PUT',
                            headers: authHeaders(),
                            body: JSON.stringify({
                                name: document.getElementById('pName').value.trim(),
                                bio: document.getElementById('pBio').value,
                                avatar: avatarInput.value.trim()
                            })
                        }
                    );

                    const data = await updateResponse.json();

                    if (!updateResponse.ok) {
                        throw new Error(data.message || 'Profile update failed');
                    }

                    const oldUser = featureUser() || {};

                    localStorage.setItem(
                        'blogUser',
                        JSON.stringify({
                            ...oldUser,
                            name: data.user.name,
                            avatar: data.user.avatar,
                            bio: data.user.bio
                        })
                    );

                    message.textContent = 'Profile updated successfully!';
                    message.style.color = '#28734b';

                    updatePreview();

                } catch (error) {
                    message.textContent = error.message;
                    message.style.color = '#c0392b';
                } finally {
                    saveButton.disabled = false;
                    saveButton.textContent = 'Save Profile';
                }
            }
        );

        /* LOAD PUBLISHED STORIES */

        const blogResponse = await fetch(`${FEATURE_API}/blogs`);
        const blogs = await blogResponse.json();

        if (!blogResponse.ok) {
            throw new Error('Unable to load published stories');
        }

        const myBlogs = blogs.filter(blog =>
            blog.author?._id === user.id ||
            blog.author === user.id
        );

        document.getElementById('myStories').innerHTML =
            myBlogs.map(card).join('') ||
            '<p>You have not published any stories yet.</p>';

    } catch (error) {
        root.textContent = error.message;
    }
}

/* =========================================
   BOOKMARKS PAGE
========================================= */

async function bookmarksPage() {
    const root = document.getElementById('featureRoot');

    try {
        const response = await fetch(
            `${FEATURE_API}/auth/bookmarks`,
            { headers: authHeaders() }
        );

        const blogs = await response.json();

        if (!response.ok) {
            throw new Error(blogs.message || 'Unable to load bookmarks');
        }

        root.innerHTML = `
            <h1>My Saved Stories</h1>
            <div class="feature-grid">
                ${
                    blogs.length
                        ? blogs.map(card).join('')
                        : '<p>You have not bookmarked any stories yet.</p>'
                }
            </div>
        `;

    } catch (error) {
        root.textContent = error.message;
    }
}

/* =========================================
   ADMIN DASHBOARD
========================================= */

async function adminPage() {
    const root = document.getElementById('featureRoot');

    try {
        const [summaryResponse, usersResponse, blogsResponse] =
            await Promise.all([
                fetch(`${FEATURE_API}/blogs/admin/summary`, {
                    headers: authHeaders()
                }),

                fetch(`${FEATURE_API}/blogs/admin/users`, {
                    headers: authHeaders()
                }),

                fetch(`${FEATURE_API}/blogs`, {
                    headers: authHeaders()
                })
            ]);

        const stats = await summaryResponse.json();
        const users = await usersResponse.json();
        const blogs = await blogsResponse.json();

        if (!summaryResponse.ok) {
            throw new Error(stats.message || 'Admin access required');
        }

        root.innerHTML = `
            <div class="admin-heading">
                <div>
                    <h1>Admin Dashboard</h1>
                    <p>Manage your BlogSpace community.</p>
                </div>

                <button class="admin-refresh" id="refreshAdmin">
                    ↻ Refresh
                </button>
            </div>

            <div class="admin-stats">

                <div class="admin-stat-card">
                    <span>Total Users</span>
                    <strong>${stats.users}</strong>
                </div>

                <div class="admin-stat-card">
                    <span>Total Blogs</span>
                    <strong>${stats.blogs}</strong>
                </div>

                <div class="admin-stat-card">
                    <span>Total Comments</span>
                    <strong>${stats.comments}</strong>
                </div>

                <div class="admin-stat-card">
                    <span>Community</span>
                    <strong>Active</strong>
                </div>

            </div>

            <section class="admin-section">
                <h2>Manage Users</h2>

                <input
                    type="search"
                    id="adminSearch"
                    class="admin-search"
                    placeholder="Search users by name or email..."
                >

                <div id="adminUsers">
                    ${
                        users.map(user => `
                            <div class="admin-item"
                                data-user="${esc(user.name)} ${esc(user.email)}">

                                <div class="admin-item-content">
                                    <h3>${esc(user.name)}</h3>
                                    <p>${esc(user.email)}</p>
                                    <span class="admin-role">
                                        ${esc(user.role || 'user')}
                                    </span>
                                </div>

                                ${
                                    user.role !== 'admin'
                                        ? `<button
                                            class="admin-delete"
                                            data-delete-user="${esc(user._id)}">
                                            Delete User
                                           </button>`
                                        : ''
                                }

                            </div>
                        `).join('')
                    }
                </div>
            </section>

            <section class="admin-section">
                <h2>Published Blogs</h2>

                <div>
                    ${
                        blogs.map(blog => `
                            <div class="admin-item">
                                <div class="admin-item-content">
                                    <h3>${esc(blog.title)}</h3>
                                    <p>Author: ${esc(blog.author?.name || 'Unknown')}</p>
                                    <p>Likes: ${(blog.likes || []).length}
                                       · Views: ${blog.views || 0}</p>
                                </div>

                                <a href="post.html?id=${encodeURIComponent(blog._id)}">
                                    View Blog
                                </a>
                            </div>
                        `).join('') || '<p>No blogs published yet.</p>'
                    }
                </div>
            </section>
        `;

        document.getElementById('refreshAdmin').onclick = adminPage;

        /* SEARCH USERS */

        document.getElementById('adminSearch').addEventListener(
            'input',
            event => {
                const search = event.target.value.toLowerCase();

                document.querySelectorAll('[data-user]').forEach(item => {
                    item.style.display =
                        item.dataset.user.toLowerCase().includes(search)
                            ? 'flex'
                            : 'none';
                });
            }
        );

        /* DELETE USER */

        document.querySelectorAll('[data-delete-user]').forEach(button => {
            button.addEventListener('click', () => {
                removeUser(button.dataset.deleteUser);
            });
        });

    } catch (error) {
        root.textContent = error.message;
    }
}

async function removeUser(id) {
    if (!confirm('Are you sure you want to delete this user and their blogs?')) {
        return;
    }

    try {
        const response = await fetch(
            `${FEATURE_API}/blogs/admin/users/${encodeURIComponent(id)}`,
            {
                method: 'DELETE',
                headers: authHeaders()
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Unable to delete user');
        }

        alert(data.message);
        await adminPage();

    } catch (error) {
        alert(error.message);
    }
}

/* =========================================
   LIKE, BOOKMARK AND COMMENTS ON POST PAGE
========================================= */

if (location.pathname.endsWith('post.html')) {

    document.addEventListener('DOMContentLoaded', () => {

        const timer = setInterval(() => {

            const root = document.getElementById('blogDetail');

            if (!root || !root.querySelector('h1')) {
                return;
            }

            clearInterval(timer);

            const blogId = new URLSearchParams(location.search).get('id');

            if (!blogId) return;

            const box = document.createElement('section');
            box.className = 'feature-card';

            box.innerHTML = `
                <div class="post-actions">
                    <button id="likeAction">♥ Like</button>
                    <button id="bookmarkAction">☆ Bookmark</button>
                </div>

                <p id="actionMessage"></p>

                <h2>Comments</h2>

                <form id="commentForm">
                    <textarea
                        id="commentText"
                        placeholder="Share your thoughts..."
                        required
                    ></textarea>

                    <button type="submit">Post Comment</button>
                </form>

                <div id="commentList"></div>
            `;

            root.appendChild(box);

            const likeButton = box.querySelector('#likeAction');
            const bookmarkButton = box.querySelector('#bookmarkAction');
            const commentList = box.querySelector('#commentList');
            const message = box.querySelector('#actionMessage');

            /* LOAD COMMENTS AND LIKE COUNT */

            async function loadPostFeatures() {
                try {
                    const response = await fetch(
                        `${FEATURE_API}/blogs/${encodeURIComponent(blogId)}`
                    );

                    const blog = await response.json();

                    if (!response.ok) {
                        throw new Error(blog.message || 'Unable to load comments');
                    }

                    commentList.innerHTML =
                        (blog.comments || []).map(comment => `
                            <p>
                                <b>${esc(comment.user?.name || 'Reader')}</b>
                                ${esc(comment.text)}
                            </p>
                        `).join('') || '<p>No comments yet. Be the first to comment!</p>';

                    likeButton.textContent =
                        `♥ Like (${(blog.likes || []).length})`;

                } catch (error) {
                    commentList.textContent = error.message;
                }
            }

            /* LIKE BUTTON */

            likeButton.onclick = async () => {
                if (!featureToken()) {
                    alert('Please login first.');
                    return;
                }

                try {
                    const response = await fetch(
                        `${FEATURE_API}/blogs/${encodeURIComponent(blogId)}/like`,
                        {
                            method: 'POST',
                            headers: authHeaders()
                        }
                    );

                    const data = await response.json();

                    if (!response.ok) {
                        throw new Error(data.message || 'Unable to like blog');
                    }

                    likeButton.textContent =
                        `♥ ${data.liked ? 'Liked' : 'Like'} (${data.likes})`;

                } catch (error) {
                    alert(error.message);
                }
            };

            /* BOOKMARK BUTTON */

            bookmarkButton.onclick = async () => {
                if (!featureToken()) {
                    alert('Please login first.');
                    return;
                }

                try {
                    const response = await fetch(
                        `${FEATURE_API}/auth/bookmarks/${encodeURIComponent(blogId)}`,
                        {
                            method: 'POST',
                            headers: authHeaders()
                        }
                    );

                    const data = await response.json();

                    if (!response.ok) {
                        throw new Error(data.message || 'Unable to bookmark blog');
                    }

                    message.textContent = data.message;

                } catch (error) {
                    message.textContent = error.message;
                }
            };

            /* COMMENT FORM */

            box.querySelector('#commentForm').onsubmit = async event => {
                event.preventDefault();

                if (!featureToken()) {
                    alert('Please login first.');
                    return;
                }

                const textarea = box.querySelector('#commentText');
                const comment = textarea.value.trim();

                if (!comment) return;

                try {
                    const response = await fetch(
                        `${FEATURE_API}/blogs/${encodeURIComponent(blogId)}/comments`,
                        {
                            method: 'POST',
                            headers: authHeaders(),
                            body: JSON.stringify({ text: comment })
                        }
                    );

                    const data = await response.json();

                    if (!response.ok) {
                        throw new Error(data.message || 'Unable to post comment');
                    }

                    textarea.value = '';
                    await loadPostFeatures();

                } catch (error) {
                    alert(error.message);
                }
            };

            loadPostFeatures();

        }, 250);

    });
}
