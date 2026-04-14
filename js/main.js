/**
 * Основной файл клиентской логики
 * Мобильное меню, навигация, анимации, утилиты
 * Примечание: Обработка формы вынесена в js/form-handler.js
 */

// ============================================
// ДОЖИДАЕМСЯ ЗАГРУЗКИ DOM ПЕРЕД ИНИЦИАЛИЗАЦИЕЙ
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    initMobileMenu();
    initSmoothScroll();
    initScrollAnimations();
    initHeaderScroll();
    initActiveMenu();
    initCallbackButton();
    
    console.log('✅ main.js initialized');
});

// ============================================
// МОБИЛЬНОЕ МЕНЮ
// ============================================
function initMobileMenu() {
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');
    
    if (!hamburger || !navMenu) return;
    
    hamburger.addEventListener('click', () => {
        hamburger.classList.toggle('active');
        navMenu.classList.toggle('active');
    });
    
    // Закрываем меню при клике на ссылку
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            hamburger.classList.remove('active');
            navMenu.classList.remove('active');
        });
    });
}

// ============================================
// ПЛАВНАЯ ПРОКРУТКА К ЯКОРЯМ
// Работает вместе с CSS scroll-behavior: smooth
// ============================================
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            
            // Пропускаем внешние ссылки и пустые якоря
            if (href === '#' || href === '' || href.includes('://')) return;
            
            // Извлекаем ID целевого элемента
            const targetId = href.includes('#') ? href.split('#')[1] : href;
            const target = document.getElementById(targetId);
            
            if (target) {
                // CSS scroll-behavior сделает прокрутку плавной
                // preventDefault нужен только если есть другие обработчики
                e.preventDefault();
                
                // Прокрутка с учётом фиксированной шапки
                const headerOffset = 80;
                const elementPosition = target.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
                
                window.scrollTo({
                    top: offsetPosition,
                    behavior: 'smooth'
                });
                
                // Обновляем активный пункт меню
                updateActiveMenu(targetId);
            }
        });
    });
}

// ============================================
// АНИМАЦИЯ ПОЯВЛЕНИЯ ЭЛЕМЕНТОВ ПРИ СКРОЛЛЕ
// ============================================
function initScrollAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
                observer.unobserve(entry.target); // Отключаем наблюдение после анимации
            }
        });
    }, observerOptions);
    
    document.querySelectorAll('.object-card, .service-card, .equipment-card').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = 'all 0.6s ease';
        observer.observe(el);
    });
}

// ============================================
// ИЗМЕНЕНИЕ ШАПКИ ПРИ СКРОЛЛЕ
// ============================================
function initHeaderScroll() {
    const header = document.querySelector('.header');
    if (!header) return;
    
    window.addEventListener('scroll', () => {
        if (window.scrollY > 100) {
            header.style.background = '#FFFFFF';
            header.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.1)';
        } else {
            header.style.background = '#FFFFFF';
            header.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.05)';
        }
    }, { passive: true }); // Оптимизация производительности
}

// ============================================
// АКТИВНЫЙ ПУНКТ МЕНЮ ПРИ СКРОЛЛЕ
// ============================================
function initActiveMenu() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');
    
    if (!sections.length || !navLinks.length) return;
    
    window.addEventListener('scroll', () => {
        let current = '';
        
        sections.forEach(section => {
            const sectionTop = section.offsetTop - 150; // Отступ для точности
            if (window.scrollY >= sectionTop) {
                current = section.getAttribute('id');
            }
        });
        
        updateActiveMenu(current);
    }, { passive: true });
}

// Вспомогательная функция для обновления активного меню
function updateActiveMenu(activeId) {
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        const href = link.getAttribute('href');
        const linkTarget = href?.includes('#') ? href.split('#')[1] : href;
        if (linkTarget === activeId) {
            link.classList.add('active');
        }
    });
}

// ============================================
// КНОПКА "ЗАКАЗАТЬ ЗВОНОК" - СКРОЛЛ К КОНТАКТАМ
// ============================================
function initCallbackButton() {
    const callbackBtn = document.querySelector('.btn-callback');
    const contactsSection = document.getElementById('contacts');
    
    if (!callbackBtn || !contactsSection) return;
    
    callbackBtn.addEventListener('click', (e) => {
        e.preventDefault();
        
        // Плавная прокрутка к контактам
        const headerOffset = 80;
        const elementPosition = contactsSection.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
        
        window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
        });
        
        // Визуальный эффект подсветки секции
        contactsSection.style.transition = 'background-color 0.3s ease';
        contactsSection.style.backgroundColor = '#FFF9E6';
        setTimeout(() => {
            contactsSection.style.backgroundColor = '';
        }, 1000);
        
        // Обновляем активный пункт меню
        updateActiveMenu('contacts');
        
        console.log('📞 Прокрутка к контактам');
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
// ГЛОБАЛЬНАЯ ФУНКЦИЯ УВЕДОМЛЕНИЙ
// (используется и в form-handler.js)
// ============================================
function showNotification(type, message) {
    const existing = document.querySelector('.notification');
    if (existing) existing.remove();
    
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <span class="notification-icon">${type === 'success' ? '✓' : '⚠'}</span>
            <span class="notification-message">${message}</span>
            <button class="notification-close" type="button" aria-label="Закрыть">×</button>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    requestAnimationFrame(() => notification.classList.add('show'));
    
    notification.querySelector('.notification-close')?.addEventListener('click', () => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    });
    
    setTimeout(() => {
        if (notification.parentNode) {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }
    }, 5000);
}