// js/phone-mask.js
class PhoneMask {
    constructor(input) {
        this.input = input;
        this.placeholder = '+7 (___) ___-__-__';
        this.init();
    }
    
    init() {
        this.input.setAttribute('type', 'tel');
        this.input.setAttribute('placeholder', this.placeholder);
        this.input.setAttribute('pattern', '^\\+7 \\(\\d{3}\\) \\d{3}-\\d{2}-\\d{2}$');
        
        this.input.addEventListener('input', (e) => this.format(e));
        this.input.addEventListener('focus', () => this.addPlusSeven());
        this.input.addEventListener('blur', () => this.validate());
    }
    
    addPlusSeven() {
        if (!this.input.value.startsWith('+7')) {
            this.input.value = '+7 ';
        }
    }
    
    format(e) {
        let value = this.input.value.replace(/\D/g, '');
        
        // Удаляем код страны если ввели лишний
        if (value.startsWith('8')) value = value.slice(1);
        if (value.startsWith('7')) value = value.slice(1);
        
        // Ограничиваем длину (10 цифр после +7)
        value = value.slice(0, 10);
        
        // Форматируем: +7 (XXX) XXX-XX-XX
        let formatted = '+7';
        if (value.length > 0) formatted += ' (' + value.slice(0, 3);
        if (value.length >= 4) formatted += ') ' + value.slice(3, 6);
        if (value.length >= 7) formatted += '-' + value.slice(6, 8);
        if (value.length >= 9) formatted += '-' + value.slice(8, 10);
        
        this.input.value = formatted;
    }
    
    validate() {
        const digits = this.input.value.replace(/\D/g, '').slice(-10);
        const isValid = digits.length === 10;
        
        this.input.classList.toggle('invalid', !isValid && this.input.value.length > 0);
        this.input.classList.toggle('valid', isValid);
        
        return isValid;
    }
    
    getValue() {
        return this.input.value.replace(/\D/g, '').startsWith('7') 
            ? '+' + this.input.value.replace(/\D/g, '')
            : '+7' + this.input.value.replace(/\D/g, '');
    }
}

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
    const phoneInput = document.getElementById('phone');
    if (phoneInput) new PhoneMask(phoneInput);
});