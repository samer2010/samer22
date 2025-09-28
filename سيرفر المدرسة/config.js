// إعدادات موقع مدرسة غزة ثانوي خارجي
const config = {
    // بيانات المدير
    admin: {
        username: 'sc.xg',
        password: 'samerzzzxxx2010'
    },
    
    // إعدادات الموقع
    site: {
        name: 'مدرسة غزة ثانوي خارجي',
        description: 'نظام إدارة متكامل للمدرسة',
        version: '1.0.0',
        developer: 'sc.xg'
    },
    
    // إعدادات السيرفر
    server: {
        port: 3000,
        host: '0.0.0.0',
        sessionSecret: 'school-secret-key-2024'
    },
    
    // إعدادات الأمان
    security: {
        sessionTimeout: 24 * 60 * 60 * 1000, // 24 ساعة
        maxLoginAttempts: 5,
        lockoutTime: 15 * 60 * 1000 // 15 دقيقة
    },
    
    // إعدادات WhatsApp
    whatsapp: {
        countryCode: '+970', // فلسطين
        defaultMessage: 'مرحباً، أريد التواصل معك بخصوص الدراسة'
    },
    
    // الصفوف المتاحة
    grades: {
        'grade10': {
            name: 'الصف العاشر',
            sections: 11
        },
        'grade11': {
            name: 'الصف الحادي عشر',
            divisions: {
                'scientific': {
                    name: 'القسم العلمي',
                    sections: 6
                },
                'literary': {
                    name: 'القسم الأدبي',
                    sections: 4
                }
            }
        }
    }
};

// تصدير الإعدادات
if (typeof module !== 'undefined' && module.exports) {
    module.exports = config;
}
