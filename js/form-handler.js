/**
 * Обработчик формы с полной защитой
 * CSRF-токен получается ПРИ ЗАГРУЗКЕ страницы, не при отправке!
 */

class CSRFHandler {
    constructor() {
        this.token = null;
        this.endpoint = 'api/get-csrf-token.php';
    }
    
    async fetchToken() {
        try {
            const response = await fetch(this.endpoint, {
                method: 'GET',
                credentials: 'same-origin',
                headers: { 
                    'Accept': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                }
            });
            
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            
            const data = await response.json();
            this.token = data.token;
            
            // Обновляем скрытое поле при получении токена
            this.updateFormToken();
            
            console.log('✅ CSRF токен получен при загрузке');
            return this.token;
            
        } catch (error) {
            console.error('❌ CSRF ошибка:', error);
            // Пробуем взять из существующего поля
            const hiddenInput = document.querySelector('input[name="csrf_token"]');
            if (hiddenInput && hiddenInput.value) {
                this.token = hiddenInput.value;
                return this.token;
            }
            return null;
        }
    }
    
    updateFormToken() {
        if (!this.token) return;
        
        // Обновляем все скрытые поля с name="csrf_token"
        const csrfInputs = document.querySelectorAll('input[name="csrf_token"]');
        csrfInputs.forEach(input => {
            input.value = this.token;
        });
        
        console.log('🔄 CSRF токен обновлен в форме');
    }
    
    getCurrentToken() {
        const csrfInput = document.querySelector('input[name="csrf_token"]');
        if (csrfInput && csrfInput.value) {
            this.token = csrfInput.value;
            return this.token;
        }
        return this.token;
    }
}

class SecureFormHandler {
    constructor(formId) {
        this.form = document.getElementById(formId);
        this.submitBtn = this.form?.querySelector('.btn-submit');
        this.csrfHandler = new CSRFHandler();
        this.recaptchaSiteKey = '6Le7i50sAAAAAMWBEiZCwQehfOVclqs9Q0LPD1q7';
        this.recaptchaAction = 'submit_form';
        this.apiUrl = 'send-mail.php';
        
        this.isSubmitting = false;
        this.recaptchaToken = null;
        
        if (this.form) this.init();
    }
    
    init() {
        this.form.addEventListener('submit', (e) => this.handleSubmit(e));
        this.setupRealtimeValidation();
        this.setupCharCounter();
        
        // CSRF токен получается ТОЛЬКО ПРИ ЗАГРУЗКЕ
        this.csrfHandler.fetchToken();
        
        this.initRecaptcha();
    }
    
    initRecaptcha() {
        if (typeof grecaptcha === 'undefined') {
            console.warn('⚠️ reCAPTCHA API не загружен');
            return;
        }
        console.log('✅ reCAPTCHA v3 инициализирована');
    }
    
    setupRealtimeValidation() {
        const phoneInput = document.getElementById('phone');
        const nameInput = document.getElementById('name');
        const emailInput = document.getElementById('email');
        const serviceSelect = document.getElementById('service');
        const privacyCheckbox = document.querySelector('input[name="privacy"]');
        
        if (nameInput) {
            const validateName = () => {
                const value = nameInput.value.trim();
                const isValid = value.length >= 2 && value.length <= 50 && /^[\p{L}\s'-]+$/u.test(value);
                this.toggleFieldError(nameInput, !isValid && value.length > 0);
            };
            nameInput.addEventListener('blur', validateName);
            nameInput.addEventListener('input', validateName);
        }
        
        if (phoneInput) {
            phoneInput.addEventListener('blur', () => {
                const value = phoneInput.value;
                const digits = value.replace(/\D/g, '').slice(-10);
                const isValid = digits.length === 10;
                this.toggleFieldError(phoneInput, !isValid && value.length > 0);
            });
        }
        
        if (emailInput) {
            emailInput.addEventListener('blur', () => {
                const value = emailInput.value.trim();
                if (value) {
                    const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
                    this.toggleFieldError(emailInput, !isValid);
                }
            });
        }
        
        if (serviceSelect) {
            serviceSelect.addEventListener('change', () => {
                const isValid = serviceSelect.value !== '';
                this.toggleFieldError(serviceSelect, !isValid && serviceSelect.value === '');
            });
        }
        
        if (privacyCheckbox) {
            privacyCheckbox.addEventListener('change', () => {
                const formGroup = privacyCheckbox.closest('.form-group');
                if (formGroup) formGroup.classList.toggle('error', !privacyCheckbox.checked);
            });
        }
    }
    
    setupCharCounter() {
        const textarea = document.getElementById('message');
        if (!textarea) return;
        
        const counter = document.createElement('span');
        counter.className = 'char-counter';
        counter.textContent = '0 / 1000';
        textarea.parentNode.appendChild(counter);
        
        textarea.addEventListener('input', () => {
            const length = textarea.value.length;
            counter.textContent = `${length} / 1000`;
            counter.classList.remove('warning', 'danger');
            if (length > 900) counter.classList.add('warning');
            if (length >= 1000) counter.classList.add('danger');
        });
    }
    
    toggleFieldError(input, hasError) {
        const formGroup = input.closest('.form-group');
        if (formGroup) formGroup.classList.toggle('error', hasError);
        input.classList.toggle('invalid', hasError);
        input.classList.toggle('valid', !hasError && input.value.length > 0);
    }
    
    validateForm() {
        let isValid = true;
        
        const nameInput = document.getElementById('name');
        const name = nameInput?.value.trim();
        if (!name || name.length < 2 || name.length > 50 || !/^[\p{L}\s'-]+$/u.test(name)) {
            this.toggleFieldError(nameInput, true);
            isValid = false;
        }
        
        const phoneInput = document.getElementById('phone');
        const phone = phoneInput?.value;
        const phoneDigits = phone?.replace(/\D/g, '').slice(-10);
        if (!phoneDigits || phoneDigits.length !== 10) {
            this.toggleFieldError(phoneInput, true);
            isValid = false;
        }
        
        const emailInput = document.getElementById('email');
        const email = emailInput?.value.trim();
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            this.toggleFieldError(emailInput, true);
            isValid = false;
        }
        
        const serviceSelect = document.getElementById('service');
        if (!serviceSelect?.value) {
            this.toggleFieldError(serviceSelect, true);
            isValid = false;
        }
        
        const privacyCheckbox = document.querySelector('input[name="privacy"]');
        if (!privacyCheckbox?.checked) {
            console.log('❌ Чекбокс НЕ отмечен — блокируем отправку');
            const formGroup = privacyCheckbox?.closest('.form-group');
            if (formGroup) formGroup.classList.add('error');
            isValid = false;
        }
        
        return isValid;
    }
    
    async getRecaptchaToken() {
        return new Promise((resolve) => {
            if (typeof grecaptcha === 'undefined') {
                console.warn('⚠️ reCAPTCHA API не загружен');
                resolve('');
                return;
            }
            
            grecaptcha.execute(this.recaptchaSiteKey, { action: this.recaptchaAction })
                .then(token => {
                    console.log('✅ reCAPTCHA токен получен');
                    this.recaptchaToken = token;
                    resolve(token);
                })
                .catch(err => {
                    console.error('❌ reCAPTCHA ошибка:', err);
                    resolve('');
                });
        });
    }
    
    async handleSubmit(e) {
        e.preventDefault();
        
        if (this.isSubmitting) {
            console.warn('⚠️ Форма уже отправляется');
            return;
        }
        
        console.log('📤 Начало отправки формы...');
        
        // БЛОКИРОВКА БЕЗ ЧЕКБОКСА
        const privacyCheckbox = document.querySelector('input[name="privacy"]');
        if (!privacyCheckbox?.checked) {
            console.log('🚫 Блокировка: чекбокс не отмечен');
            showNotification('error', 'Необходимо согласие на обработку данных');
            const formGroup = privacyCheckbox?.closest('.form-group');
            if (formGroup) formGroup.classList.add('error');
            return;
        }
        
        if (!this.validateForm()) {
            console.error('❌ Валидация не пройдена');
            showNotification('error', 'Пожалуйста, исправьте ошибки в форме');
            
            const firstError = this.form.querySelector('.error');
            if (firstError) {
                firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            return;
        }
        
        this.isSubmitting = true;
        this.setLoading(true);
        
        try {
            // Получаем актуальный токен из формы
            let csrfToken = this.csrfHandler.getCurrentToken();
            
            // Если токен отсутствует или устарел - получаем новый
            if (!csrfToken) {
                console.log('⚠️ CSRF токен отсутствует, получаем новый...');
                csrfToken = await this.csrfHandler.fetchToken();
            }
            
            // Дополнительная проверка: если токен все еще null - ошибка
            if (!csrfToken) {
                throw new Error('Не удалось получить CSRF токен. Обновите страницу.');
            }
            
            console.log('✅ CSRF токен:', csrfToken.substring(0, 16) + '...');
            
            // Получаем reCAPTCHA токен
            const recaptchaToken = await this.getRecaptchaToken();
            console.log('✅ reCAPTCHA токен:', recaptchaToken ? 'получен' : 'отсутствует');
            
            // Собираем данные формы
            const formData = new FormData(this.form);
            
            // Явно устанавливаем токен в FormData
            formData.set('csrf_token', csrfToken);
            
            if (recaptchaToken) {
                formData.append('g-recaptcha-response', recaptchaToken);
            }
            
            console.log('📦 Данные формы подготовлены');
            console.log('📤 POST →', this.apiUrl);
            
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                body: formData,
                credentials: 'same-origin',
                headers: {
                    'X-Requested-With': 'XMLHttpRequest'
                }
            });
            
            console.log('📥 Статус ответа:', response.status);
            
            const responseText = await response.text();
            console.log('📄 Ответ сервера:', responseText.substring(0, 100) + '...');
            
            let result;
            try {
                result = JSON.parse(responseText);
            } catch (parseError) {
                console.error('❌ Ошибка парсинга JSON:', parseError);
                throw new Error('Сервер вернул некорректный ответ');
            }
            
            if (result.success) {
                console.log('✅ Заявка успешно отправлена');
                
                // Сброс формы
                this.form.reset();
                this.form.querySelectorAll('.valid, .invalid, .error').forEach(el => {
                    el.classList.remove('valid', 'invalid', 'error');
                });
                
                showNotification('success', result.message || 'Заявка успешно отправлена!');
                
                // Получаем НОВЫЙ токен после успешной отправки
                await this.csrfHandler.fetchToken();
                console.log('🔄 Новый CSRF токен получен для следующих отправок');
                
            } else {
                console.error('❌ Ошибка сервера:', result.message);
                throw new Error(result.message || 'Ошибка отправки');
            }
            
        } catch (error) {
            console.error('❌ Ошибка формы:', error);
            
            let message = error.message;
            if (error.message.includes('CSRF')) {
                message = 'Сессия истекла. Обновите страницу.';
                // Пытаемся получить новый токен
                await this.csrfHandler.fetchToken();
            } else if (error.message.includes('reCAPTCHA')) {
                message = 'Не удалось пройти проверку на бота.';
            } else if (error.message.includes('Слишком много запросов')) {
                message = 'Подождите минуту.';
            } else {
                message = 'Ошибка сервера. Позвоните: 8 (3955) 52-08-98';
            }
            
            showNotification('error', message);
            
        } finally {
            this.isSubmitting = false;
            this.setLoading(false);
        }
    }
    
    setLoading(loading) {
        if (!this.submitBtn) return;
        
        if (loading) {
            this.submitBtn.dataset.originalText = this.submitBtn.innerText;
            this.submitBtn.innerText = 'Отправляется...';
            this.submitBtn.disabled = true;
            this.submitBtn.style.opacity = '0.7';
        } else {
            this.submitBtn.innerText = this.submitBtn.dataset.originalText || 'Отправить заявку';
            this.submitBtn.disabled = false;
            this.submitBtn.style.opacity = '1';
        }
    }
}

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

document.addEventListener('DOMContentLoaded', () => {
    new SecureFormHandler('contactForm');
    console.log('✅ form-handler.js initialized');
});