// Global variables
let allProducts = [];
let filteredProducts = [];

// DOM elements
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const subcategoryFilter = document.getElementById('subcategoryFilter');
const subcategoryContainer = document.getElementById('subcategoryContainer');
const resetBtn = document.getElementById('resetBtn');
const productGrid = document.getElementById('productGrid');
const loading = document.getElementById('loading');
const noResults = document.getElementById('noResults');
const resultsCount = document.getElementById('resultsCount');
const meatCount = document.getElementById('meatCount');
const vegetableCount = document.getElementById('vegetableCount');
const fruitCount = document.getElementById('fruitCount');
const totalCount = document.getElementById('totalCount');
const gridViewBtn = document.getElementById('gridViewBtn');
const listViewBtn = document.getElementById('listViewBtn');

// Category and subcategory mappings
const categoryMappings = {
    meat: {
        keywords: ['pork', 'fish', 'salmon', 'squid', 'shrimp', 'duck', 'frog', 'prawn', 'crab', 'meat'],
        subcategories: {
            pork: ['pork'],
            fish: ['fish'],
            salmon: ['salmon'],
            seafood: ['squid', 'shrimp', 'prawn', 'crab'],
            poultry: ['duck'],
            other_meat: ['frog', 'meat']
        }
    },
    fruit: {
        keywords: ['apple', 'orange', 'grape', 'kiwi', 'pear', 'cherry', 'strawberry', 'blueberry', 
                  'grapefruit', 'mandarin', 'lemon', 'watermelon', 'honey dew', 'dragon fruit', 
                  'mango', 'papaya', 'avocado', 'longan', 'tamarind'],
        subcategories: {
            apple: ['apple'],
            citrus: ['orange', 'lemon', 'grapefruit', 'mandarin'],
            berry: ['strawberry', 'blueberry', 'cherry'],
            grape: ['grape'],
            tropical: ['mango', 'papaya', 'dragon fruit', 'longan'],
            melon: ['watermelon', 'honey dew'],
            other_fruit: ['kiwi', 'pear', 'avocado', 'tamarind']
        }
    },
    vegetable: {
        keywords: ['cabbage', 'broccoli', 'cauliflower', 'spinach', 'lettuce', 'carrot', 'potato', 
                  'tomato', 'onion', 'garlic', 'pepper', 'chili', 'mushroom', 'bean', 'peas', 
                  'corn', 'cucumber', 'eggplant', 'celery', 'radish', 'pumpkin', 'kale', 'choy'],
        subcategories: {
            leafy: ['cabbage', 'spinach', 'lettuce', 'kale', 'choy'],
            root: ['carrot', 'potato', 'radish', 'onion', 'garlic'],
            cruciferous: ['broccoli', 'cauliflower'],
            nightshade: ['tomato', 'pepper', 'chili', 'eggplant'],
            legume: ['bean', 'peas'],
            squash: ['pumpkin', 'cucumber'],
            mushroom: ['mushroom'],
            corn: ['corn'],
            other_vegetable: ['celery']
        }
    }
};

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    loadProducts();
    setupEventListeners();
});

// Load products from JSON file
async function loadProducts() {
    try {
        showLoading();
        const response = await fetch('product_data.json');
        const data = await response.json();
        allProducts = data.map(product => ({
            ...product,
            category: categorizeProduct(product.description),
            subcategory: getSubcategory(product.description)
        }));
        filteredProducts = [...allProducts];
        displayProducts();
        updateStats();
        hideLoading();
    } catch (error) {
        console.error('Error loading products:', error);
        hideLoading();
        showNoResults();
    }
}

// Setup event listeners
function setupEventListeners() {
    searchInput.addEventListener('input', debounce(filterProducts, 300));
    categoryFilter.addEventListener('change', onCategoryChange);
    subcategoryFilter.addEventListener('change', filterProducts);
    resetBtn.addEventListener('click', resetFilters);
    gridViewBtn.addEventListener('click', () => setViewMode('grid'));
    listViewBtn.addEventListener('click', () => setViewMode('list'));
    
    // Enter key support for search
    searchInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            filterProducts();
        }
    });
}

// Categorize product based on description
function categorizeProduct(description) {
    const desc = description.toLowerCase();
    
    for (const [category, config] of Object.entries(categoryMappings)) {
        if (config.keywords.some(keyword => desc.includes(keyword))) {
            return category;
        }
    }
    
    return 'other';
}

// Get subcategory based on description
function getSubcategory(description) {
    const desc = description.toLowerCase();
    
    for (const [category, config] of Object.entries(categoryMappings)) {
        for (const [subcategory, keywords] of Object.entries(config.subcategories)) {
            if (keywords.some(keyword => desc.includes(keyword))) {
                return subcategory;
            }
        }
    }
    
    return 'other';
}

// Handle category filter change
function onCategoryChange() {
    const selectedCategory = categoryFilter.value;
    
    if (selectedCategory === 'all') {
        subcategoryContainer.style.display = 'none';
    } else {
        updateSubcategoryOptions(selectedCategory);
        subcategoryContainer.style.display = 'block';
    }
    
    filterProducts();
}

// Update subcategory options based on selected category
function updateSubcategoryOptions(category) {
    subcategoryFilter.innerHTML = '<option value="all">All Sub-Categories</option>';
    
    if (category !== 'all' && categoryMappings[category]) {
        const subcategories = Object.keys(categoryMappings[category].subcategories);
        subcategories.forEach(subcategory => {
            const option = document.createElement('option');
            option.value = subcategory;
            option.textContent = subcategory.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
            subcategoryFilter.appendChild(option);
        });
    }
}

// Filter products based on search and category filters
function filterProducts() {
    const searchTerm = searchInput.value.toLowerCase().trim();
    const selectedCategory = categoryFilter.value;
    const selectedSubcategory = subcategoryFilter.value;
    
    filteredProducts = allProducts.filter(product => {
        // Search filter
        const matchesSearch = !searchTerm || 
            product.barcode.toLowerCase().includes(searchTerm) ||
            product.itemCode.toLowerCase().includes(searchTerm) ||
            product.description.toLowerCase().includes(searchTerm) ||
            (product.descriptionKhmer && product.descriptionKhmer.toLowerCase().includes(searchTerm));
        
        // Category filter
        const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
        
        // Subcategory filter
        const matchesSubcategory = selectedSubcategory === 'all' || product.subcategory === selectedSubcategory;
        
        return matchesSearch && matchesCategory && matchesSubcategory;
    });
    
    displayProducts();
    updateStats();
}

// Reset all filters
function resetFilters() {
    searchInput.value = '';
    categoryFilter.value = 'all';
    subcategoryFilter.value = 'all';
    subcategoryContainer.style.display = 'none';
    filteredProducts = [...allProducts];
    displayProducts();
    updateStats();
}

// Set view mode (grid or list)
function setViewMode(mode) {
    if (mode === 'grid') {
        gridViewBtn.classList.add('active');
        listViewBtn.classList.remove('active');
        productGrid.className = 'products-grid';
    } else {
        listViewBtn.classList.add('active');
        gridViewBtn.classList.remove('active');
        productGrid.className = 'products-list';
    }
}

// Display products in the grid
function displayProducts() {
    if (filteredProducts.length === 0) {
        showNoResults();
        return;
    }
    
    hideNoResults();
    
    productGrid.innerHTML = filteredProducts.map(product => `
        <div class="product-card ${product.category}">
            <div class="barcode">${product.barcode}</div>
            <div class="item-code">${product.itemCode}</div>
            <div class="description">${product.description}</div>
            ${product.descriptionKhmer ? `<div class="description-khmer">${product.descriptionKhmer}</div>` : ''}
            <div class="tags">
                <span class="category">${product.category}</span>
                <span class="subcategory">${product.subcategory.replace('_', ' ')}</span>
            </div>
        </div>
    `).join('');
}

// Update statistics
function updateStats() {
    const meatItems = allProducts.filter(p => p.category === 'meat').length;
    const vegetableItems = allProducts.filter(p => p.category === 'vegetable').length;
    const fruitItems = allProducts.filter(p => p.category === 'fruit').length;
    const totalItems = allProducts.length;
    
    // Animate counters
    animateCounter(meatCount, meatItems);
    animateCounter(vegetableCount, vegetableItems);
    animateCounter(fruitCount, fruitItems);
    animateCounter(totalCount, totalItems);
    
    // Update results count
    resultsCount.textContent = `${filteredProducts.length} Items Found`;
}

// Animate counter numbers
function animateCounter(element, target) {
    const current = parseInt(element.textContent) || 0;
    const increment = target > current ? 1 : -1;
    const step = Math.abs(Math.ceil((target - current) / 20));
    
    if (current !== target) {
        element.textContent = current + (increment * step);
        setTimeout(() => animateCounter(element, target), 50);
    } else {
        element.textContent = target;
    }
}

// Show loading state
function showLoading() {
    loading.style.display = 'block';
    productGrid.style.display = 'none';
    noResults.style.display = 'none';
}

// Hide loading state
function hideLoading() {
    loading.style.display = 'none';
    productGrid.style.display = 'grid';
}

// Show no results message
function showNoResults() {
    noResults.style.display = 'block';
    productGrid.style.display = 'none';
}

// Hide no results message
function hideNoResults() {
    noResults.style.display = 'none';
    productGrid.style.display = 'grid';
}

// Debounce function to limit search frequency
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

