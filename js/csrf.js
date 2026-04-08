/**
 * Модуль управления CSRF-токенами
 * Используется form-handler.js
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
                headers: { 'Accept': 'application/json' }
            });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const data = await response.json();
            this.token = data.token;
            const csrfInput = document.querySelector('input[name="csrf_token"]');
            if (csrfInput) csrfInput.value = this.token;
            return this.token;
        } catch (error) {
            console.error('CSRF Error:', error);
            const hiddenInput = document.querySelector('input[name="csrf_token"]');
            if (hiddenInput && hiddenInput.value) {
                this.token = hiddenInput.value;
                return this.token;
            }
            return null;
        }
    }
    
    appendToFormData(formData) {
        if (this.token) formData.append('csrf_token', this.token);
        return formData;
    }
}