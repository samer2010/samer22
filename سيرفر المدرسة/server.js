const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '50mb' }));
app.use(express.static('.'));

// Session configuration
app.use(session({
    secret: 'school-secret-key-2024',
    resave: false,
    saveUninitialized: false,
    cookie: { 
        secure: false,
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
}));

// Load configuration
let config = {};
try {
    const configData = fs.readFileSync('./config.js', 'utf8');
    // Extract config object from JS file
    const configMatch = configData.match(/const\s+config\s*=\s*({[\s\S]*?});/);
    if (configMatch) {
        config = eval('(' + configMatch[1] + ')');
    }
} catch (error) {
    console.error('Error loading config:', error);
    config = {
        admin: {
            username: 'sc.xg',
            password: 'samerzzzxxx2010'
        }
    };
}

// Authentication middleware
const requireAuth = (req, res, next) => {
    if (req.session && req.session.authenticated) {
        return next();
    } else {
        return res.status(401).json({ error: 'غير مصرح لك بالوصول' });
    }
};

// Routes

// Main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Admin login page
app.get('/admin', (req, res) => {
    if (req.session && req.session.authenticated) {
        res.sendFile(path.join(__dirname, 'admin.html'));
    } else {
        res.sendFile(path.join(__dirname, 'login.html'));
    }
});

// Login endpoint
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    
    if (username === config.admin.username && password === config.admin.password) {
        req.session.authenticated = true;
        req.session.username = username;
        res.json({ success: true, message: 'تم تسجيل الدخول بنجاح' });
    } else {
        res.status(401).json({ success: false, message: 'اسم المستخدم أو كلمة المرور غير صحيحة' });
    }
});

// Logout endpoint
app.post('/api/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({ error: 'خطأ في تسجيل الخروج' });
        }
        res.json({ success: true, message: 'تم تسجيل الخروج بنجاح' });
    });
});

// Get all data
app.get('/api/data', (req, res) => {
    try {
        const dataContent = fs.readFileSync('./data.js', 'utf8');
        const newsContent = fs.readFileSync('./news.json', 'utf8');
        
        // Extract data from JS file
        const dataMatch = dataContent.match(/const\s+schoolData\s*=\s*({[\s\S]*?});/);
        let schoolData = {};
        if (dataMatch) {
            schoolData = eval('(' + dataMatch[1] + ')');
        }
        
        const newsData = JSON.parse(newsContent);
        
        res.json({
            schoolData,
            newsData
        });
    } catch (error) {
        console.error('Error reading data:', error);
        res.status(500).json({ error: 'خطأ في قراءة البيانات' });
    }
});

// Update school data
app.post('/api/data/school', requireAuth, (req, res) => {
    try {
        const newData = req.body;
        const jsContent = `// بيانات مدرسة غزة ثانوي خارجي
const schoolData = ${JSON.stringify(newData, null, 4)};

// تصدير البيانات للاستخدام في المتصفح
if (typeof module !== 'undefined' && module.exports) {
    module.exports = schoolData;
}`;
        
        fs.writeFileSync('./data.js', jsContent, 'utf8');
        res.json({ success: true, message: 'تم تحديث البيانات بنجاح' });
    } catch (error) {
        console.error('Error updating school data:', error);
        res.status(500).json({ error: 'خطأ في تحديث البيانات' });
    }
});

// Update news data
app.post('/api/data/news', requireAuth, (req, res) => {
    try {
        const newsData = req.body;
        fs.writeFileSync('./news.json', JSON.stringify(newsData, null, 2), 'utf8');
        res.json({ success: true, message: 'تم تحديث الأخبار بنجاح' });
    } catch (error) {
        console.error('Error updating news:', error);
        res.status(500).json({ error: 'خطأ في تحديث الأخبار' });
    }
});

// Add news item
app.post('/api/news/add', requireAuth, (req, res) => {
    try {
        const { title, content, badge, sections, mediaUrl, mediaType } = req.body;
        
        const newsContent = fs.readFileSync('./news.json', 'utf8');
        const newsData = JSON.parse(newsContent);
        
        const newsItem = {
            id: Date.now().toString(),
            title,
            content,
            date: new Date().toLocaleDateString('ar-EG', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            }),
            badge,
            timestamp: new Date().toISOString()
        };
        
        if (mediaUrl) {
            if (mediaType === 'video') {
                newsItem.video = mediaUrl;
            } else {
                newsItem.image = mediaUrl;
            }
        }
        
        // Add to selected sections
        sections.forEach(section => {
            const [grade, division, sectionName] = section.split('-');
            
            if (!newsData[grade]) newsData[grade] = {};
            if (!newsData[grade][division]) newsData[grade][division] = {};
            if (!newsData[grade][division][sectionName]) newsData[grade][division][sectionName] = [];
            
            newsData[grade][division][sectionName].unshift(newsItem);
        });
        
        fs.writeFileSync('./news.json', JSON.stringify(newsData, null, 2), 'utf8');
        res.json({ success: true, message: 'تم إضافة الخبر بنجاح' });
    } catch (error) {
        console.error('Error adding news:', error);
        res.status(500).json({ error: 'خطأ في إضافة الخبر' });
    }
});

// Delete news item
app.delete('/api/news/:grade/:division/:section/:id', requireAuth, (req, res) => {
    try {
        const { grade, division, section, id } = req.params;
        
        const newsContent = fs.readFileSync('./news.json', 'utf8');
        const newsData = JSON.parse(newsContent);
        
        if (newsData[grade] && newsData[grade][division] && newsData[grade][division][section]) {
            newsData[grade][division][section] = newsData[grade][division][section].filter(
                item => item.id !== id
            );
        }
        
        fs.writeFileSync('./news.json', JSON.stringify(newsData, null, 2), 'utf8');
        res.json({ success: true, message: 'تم حذف الخبر بنجاح' });
    } catch (error) {
        console.error('Error deleting news:', error);
        res.status(500).json({ error: 'خطأ في حذف الخبر' });
    }
});

// Add teacher
app.post('/api/teachers/add', requireAuth, (req, res) => {
    try {
        const { name, subject, phone, grade, division, section } = req.body;
        
        const dataContent = fs.readFileSync('./data.js', 'utf8');
        const dataMatch = dataContent.match(/const\s+schoolData\s*=\s*({[\s\S]*?});/);
        let schoolData = {};
        if (dataMatch) {
            schoolData = eval('(' + dataMatch[1] + ')');
        }
        
        const teacher = {
            id: Date.now().toString(),
            name,
            subject,
            phone,
            avatar: name.charAt(0)
        };
        
        if (!schoolData[grade]) schoolData[grade] = {};
        if (!schoolData[grade][division]) schoolData[grade][division] = {};
        if (!schoolData[grade][division][section]) schoolData[grade][division][section] = { teachers: [] };
        if (!schoolData[grade][division][section].teachers) schoolData[grade][division][section].teachers = [];
        
        schoolData[grade][division][section].teachers.push(teacher);
        
        const jsContent = `// بيانات مدرسة غزة ثانوي خارجي
const schoolData = ${JSON.stringify(schoolData, null, 4)};

// تصدير البيانات للاستخدام في المتصفح
if (typeof module !== 'undefined' && module.exports) {
    module.exports = schoolData;
}`;
        
        fs.writeFileSync('./data.js', jsContent, 'utf8');
        res.json({ success: true, message: 'تم إضافة المعلم بنجاح' });
    } catch (error) {
        console.error('Error adding teacher:', error);
        res.status(500).json({ error: 'خطأ في إضافة المعلم' });
    }
});

// Get system status
app.get('/api/status', (req, res) => {
    res.json({
        status: 'running',
        timestamp: new Date().toISOString(),
        authenticated: req.session && req.session.authenticated || false
    });
});

// Catch all route - serve index.html for any unknown routes
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Server Error:', error);
    res.status(500).json({ error: 'خطأ في الخادم' });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on http://0.0.0.0:${PORT}`);
    console.log(`🌐 Access from network: http://172.245.232.168:${PORT}`);
    console.log(`📱 Admin panel: http://172.245.232.168:${PORT}/admin`);
    console.log(`👤 Admin credentials: ${config.admin.username} / ${config.admin.password}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('SIGINT received, shutting down gracefully');
    process.exit(0);
});
