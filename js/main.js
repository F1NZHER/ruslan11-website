/**
 * Основной файл клиентской логики
 * Мобильное меню, навигация, анимации, утилиты
 * Примечание: Обработка формы вынесена в js/form-handler.js
 */

// ============================================
// МОБИЛЬНОЕ МЕНЮ
// ============================================
const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');

if (hamburger && navMenu) {
    hamburger.addEventListener('click', () => {
        hamburger.classList.toggle('active');
        navMenu.classList.toggle('active');
    });
    
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            hamburger.classList.remove('active');
            navMenu.classList.remove('active');
        });
    });
}

// ============================================
// ПЛАВНАЯ ПРОКРУТКА К ЯКОРЯМ
// ============================================
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        e.preventDefault();
        const targetId = this.getAttribute('href');
        const targetSelector = targetId.startsWith('index.html') ? targetId.split('#')[1] : targetId;
        const target = document.querySelector(targetSelector);
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
});

// ============================================
// АНИМАЦИЯ ПОЯВЛЕНИЯ ЭЛЕМЕНТОВ ПРИ СКРОЛЛЕ
// ============================================
const observerOptions = { threshold: 0.1, rootMargin: '0px 0px -50px 0px' };
const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

document.querySelectorAll('.object-card, .service-card, .equipment-card').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(30px)';
    el.style.transition = 'all 0.6s ease';
    observer.observe(el);
});

// ============================================
// ИЗМЕНЕНИЕ ШАПКИ ПРИ СКРОЛЛЕ
// ============================================
window.addEventListener('scroll', () => {
    const header = document.querySelector('.header');
    if (!header) return;
    if (window.scrollY > 100) {
        header.style.background = '#FFFFFF';
        header.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.1)';
    } else {
        header.style.background = '#FFFFFF';
        header.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.05)';
    }
});

// ============================================
// АКТИВНЫЙ ПУНКТ МЕНЮ ПРИ СКРОЛЛЕ
// ============================================
const sections = document.querySelectorAll('section[id]');
window.addEventListener('scroll', () => {
    let current = '';
    sections.forEach(section => {
        const sectionTop = section.offsetTop - 100;
        if (window.scrollY >= sectionTop) current = section.getAttribute('id');
    });
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        const href = link.getAttribute('href');
        const linkTarget = href.includes('#') ? href.split('#')[1] : href;
        if (linkTarget === current) link.classList.add('active');
    });
});

// ============================================
// КНОПКА "ЗАКАЗАТЬ ЗВОНОК"
// ============================================
const callbackBtn = document.querySelector('.btn-callback');
if (callbackBtn) {
    callbackBtn.addEventListener('click', function(e) {
        e.preventDefault();
        const contactsSection = document.querySelector('#contacts');
        if (contactsSection) {
            contactsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
            contactsSection.style.transition = 'background-color 0.3s ease';
            contactsSection.style.backgroundColor = '#FFF9E6';
            setTimeout(() => { contactsSection.style.backgroundColor = ''; }, 1000);
        }
    });
}

// ============================================
// ФУНКЦИЯ КОПИРОВАНИЯ РЕКВИЗИТОВ
// ============================================
function copyRequisites() {
    const requisites = `ООО "Руслан-11"
ИНН: 3801118842
КПП: 380101001
ОГРН: 1123801001587
Юридический адрес: 665813, Иркутская область, г. Ангарск, кв-л 89, д. 24, пом. 41
Уставный капитал: 10 000 руб.
Руководитель: Авакян Жирайр Мамиконович
Телефон: 8 (3955) 52-08-98
Email: ruslan11-anm@mail.ru`;
    
    if (navigator.clipboard) {
        navigator.clipboard.writeText(requisites).then(() => {
            showNotification('success', 'Реквизиты скопированы в буфер обмена');
        }).catch(() => fallbackCopyText(requisites));
    } else {
        fallbackCopyText(requisites);
    }
}

function fallbackCopyText(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    try {
        document.execCommand('copy');
        showNotification('success', 'Реквизиты скопированы в буфер обмена');
    } catch (err) {
        showNotification('error', 'Не удалось скопировать реквизиты');
    }
    document.body.removeChild(textarea);
}

// ============================================
// ИНИЦИАЛИЗАЦИЯ ПОСЛЕ ЗАГРУЗКИ DOM
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    console.log('✅ main.js initialized');
});