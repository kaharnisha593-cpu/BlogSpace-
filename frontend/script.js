
const API = 'https://blogspace-ku81.onrender.com/api';

let allBlogs = [];
let selectedCategory = 'All';

function getToken() {
    return localStorage.getItem('blogToken');
}

function updateNavigation() {
    const loggedIn = Boolean(getToken());

    const loginLink = document.getElementById('loginLink');
    const createLink = document.getElementById('createLink');
    const logoutBtn = document.getElementById('logoutBtn');
    const joinBtn = document.getElementById('joinBtn');
    const ctaWriteBtn = document.getElementById('ctaWriteBtn');

    if (loginLink) loginLink.style.display = loggedIn ? 'none' : 'inline';
    if (createLink) createLink.style.display = loggedIn ? 'inline-block' : 'none';
    if (logoutBtn) logoutBtn.style.display = loggedIn ? 'inline-block' : 'none';

    if (joinBtn && loggedIn) {
        joinBtn.href = 'create-post.html';
        joinBtn.textContent = 'Write your first story';
    }

    if (ctaWriteBtn && loggedIn) {
        ctaWriteBtn.href = 'create-post.html';
    }
}

function logout() {
    localStorage.removeItem('blogToken');
    localStorage.removeItem('blogUser');
    window.location.href = 'index.html';
}

document.addEventListener('DOMContentLoaded', () => {

    updateNavigation();

    const logoutBtn = document.getElementById('logoutBtn');

    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }

    if (document.getElementById('blogContainer')) {
        loadBlogs();
        setupSearch();
        setupCategories();
        setupSorting();
    }

});

// LOAD BLOGS FROM BACKEND

async function loadBlogs() {

    const container = document.getElementById('blogContainer');

    container.innerHTML = '<div class="loading-card">Loading beautiful stories...</div>';

    try {

        const response = await fetch(`${API}/blogs`);

        if (!response.ok) {
            throw new Error('Unable to load stories.');
        }

        const data = await response.json();

        allBlogs = Array.isArray(data) ? data : [];

        updateStatistics();
        displayFeaturedBlog();
        displayBlogs(allBlogs);

    } catch (error) {

        container.innerHTML = `
            <div class="loading-card">
                <h3>Unable to load stories</h3>
                <p>Please make sure your backend server and MongoDB are running.</p>
                <button class="btn-primary" onclick="loadBlogs()">Try again</button>
            </div>
        `;

    }

}

// UPDATE HOMEPAGE STATISTICS

function updateStatistics() {

    const blogCount = document.getElementById('blogCount');
    const authorCount = document.getElementById('authorCount');

    if (blogCount) {
        blogCount.textContent = allBlogs.length;
    }

    if (authorCount) {

        const authors = new Set(
            allBlogs
                .map(blog => blog.author?._id || blog.author?.name)
                .filter(Boolean)
        );

        authorCount.textContent = authors.size;
    }

}

// FEATURED BLOG

function displayFeaturedBlog() {

    const featured = document.getElementById('featuredBlog');

    if (!featured) return;

    if (allBlogs.length === 0) {
        featured.innerHTML = `
            <div class="featured-placeholder-icon">✦</div>
            <div>
                <h3>Your next favourite story is waiting.</h3>
                <p>Published articles will appear here.</p>
            </div>
        `;
        return;
    }

    const blog = allBlogs[0];

    const image = document.createElement('img');
    image.className = 'featured-card-image';
    image.src = blog.image || 'https://placehold.co/800x600?text=BlogSpace';
    image.alt = blog.title || 'Featured blog';

    image.onerror = () => {
        image.src = 'https://placehold.co/800x600?text=BlogSpace';
    };

    const content = document.createElement('div');
    content.className = 'featured-card-content';

    const category = document.createElement('span');
    category.className = 'category';
    category.textContent = blog.category || 'General';

    const title = document.createElement('h3');
    title.textContent = blog.title || 'Untitled story';

    const description = document.createElement('p');
    description.textContent = blog.description || '';

    const author = document.createElement('p');
    author.style.marginTop = '12px';
    author.textContent = `Written by ${blog.author?.name || 'Community writer'}`;

    const link = document.createElement('a');
    link.href = `post.html?id=${encodeURIComponent(blog._id)}`;
    link.textContent = 'READ THE FULL STORY →';

    content.append(category, title, description, author, link);

    featured.innerHTML = '';
    featured.className = 'featured-card';
    featured.append(image, content);

}

// DISPLAY BLOG CARDS

function displayBlogs(blogs) {

    const container = document.getElementById('blogContainer');
    const emptyState = document.getElementById('emptyState');
    const resultCount = document.getElementById('resultCount');

    container.innerHTML = '';

    if (resultCount) {
        resultCount.textContent = `${blogs.length} ${blogs.length === 1 ? 'story' : 'stories'} found`;
    }

    if (blogs.length === 0) {

        container.style.display = 'none';

        if (emptyState) {
            emptyState.style.display = 'block';
        }

        return;
    }

    container.style.display = 'grid';

    if (emptyState) {
        emptyState.style.display = 'none';
    }

    blogs.forEach(blog => {

        const card = document.createElement('article');
        card.className = 'blog-card';

        // Image
        const imageWrap = document.createElement('div');
        imageWrap.className = 'blog-card-image-wrap';

        const img = document.createElement('img');

        img.src = blog.image || 'https://placehold.co/600x400?text=BlogSpace';
        img.alt = blog.title || 'Blog image';
        img.loading = 'lazy';

        img.onerror = () => {
            img.src = 'https://placehold.co/600x400?text=BlogSpace';
        };

        imageWrap.appendChild(img);

        // Content
        const content = document.createElement('div');
        content.className = 'blog-card-content';

        const category = document.createElement('span');
        category.className = 'category';
        category.textContent = blog.category || 'General';

        const title = document.createElement('h3');
        title.textContent = blog.title || 'Untitled story';

        const description = document.createElement('p');
        description.className = 'blog-card-description';
        description.textContent = blog.description || '';

        // Author and date
        const meta = document.createElement('div');
        meta.className = 'blog-card-meta';

        const author = document.createElement('span');
        author.className = 'blog-author';
        author.textContent = `✍ ${blog.author?.name || 'Community writer'}`;

        const date = document.createElement('span');
        date.className = 'blog-date';

        if (blog.createdAt) {
            date.textContent = new Date(blog.createdAt).toLocaleDateString(
                'en-IN',
                { day: 'numeric', month: 'short', year: 'numeric' }
            );
        }

        meta.append(author, date);

        // Read more
        const link = document.createElement('a');
        link.className = 'read-more';
        link.href = `post.html?id=${encodeURIComponent(blog._id)}`;
        link.textContent = 'Read full story →';

        content.append(category, title, description, meta, link);

        card.append(imageWrap, content);

        container.appendChild(card);

    });

}

// SEARCH

function setupSearch() {

    const searchInput = document.getElementById('searchInput');
    const clearSearch = document.getElementById('clearSearch');

    if (!searchInput) return;

    searchInput.addEventListener('input', applyFilters);

    if (clearSearch) {

        clearSearch.addEventListener('click', () => {
            searchInput.value = '';
            applyFilters();
            searchInput.focus();
        });

    }

}

// CATEGORY FILTER

function setupCategories() {

    const categoryList = document.getElementById('categoryList');

    if (!categoryList) return;

    categoryList.addEventListener('click', event => {

        const button = event.target.closest('[data-category]');

        if (!button) return;

        selectedCategory = button.dataset.category;

        document.querySelectorAll('.category-chip').forEach(chip => {
            chip.classList.remove('selected');
        });

        button.classList.add('selected');

        applyFilters();

    });

}

// SORTING

function setupSorting() {

    const sortSelect = document.getElementById('sortSelect');

    if (!sortSelect) return;

    sortSelect.addEventListener('change', applyFilters);

}

// APPLY SEARCH, CATEGORY AND SORT

function applyFilters() {

    const searchInput = document.getElementById('searchInput');
    const sortSelect = document.getElementById('sortSelect');

    const term = searchInput
        ? searchInput.value.toLowerCase().trim()
        : '';

    let filtered = allBlogs.filter(blog => {

        const title = (blog.title || '').toLowerCase();
        const description = (blog.description || '').toLowerCase();
        const category = (blog.category || 'General').toLowerCase();
        const author = (blog.author?.name || '').toLowerCase();

        const matchesSearch =
            title.includes(term) ||
            description.includes(term) ||
            category.includes(term) ||
            author.includes(term);

        const matchesCategory =
            selectedCategory === 'All' ||
            (blog.category || 'General').toLowerCase() === selectedCategory.toLowerCase();

        return matchesSearch && matchesCategory;

    });

    const sortValue = sortSelect ? sortSelect.value : 'newest';

    if (sortValue === 'newest') {

        filtered.sort((a, b) =>
            new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
        );

    } else if (sortValue === 'oldest') {

        filtered.sort((a, b) =>
            new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
        );

    } else if (sortValue === 'az') {

        filtered.sort((a, b) =>
            (a.title || '').localeCompare(b.title || '')
        );

    }

    displayBlogs(filtered);

}

// RESET FILTERS

document.addEventListener('DOMContentLoaded', () => {

    const resetButton = document.getElementById('resetFilters');

    if (resetButton) {

        resetButton.addEventListener('click', () => {

            const searchInput = document.getElementById('searchInput');
            const sortSelect = document.getElementById('sortSelect');

            if (searchInput) searchInput.value = '';
            if (sortSelect) sortSelect.value = 'newest';

            selectedCategory = 'All';

            document.querySelectorAll('.category-chip').forEach(chip => {
                chip.classList.toggle(
                    'selected',
                    chip.dataset.category === 'All'
                );
            });

            applyFilters();

        });

    }

});
