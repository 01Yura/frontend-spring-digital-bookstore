# Исправление логики регистрации: убрана автоматическая выдача JWT токенов

## Проблема

При регистрации нового пользователя сразу выдавались JWT токены и происходил автоматический вход в систему, что приводило к ошибке "Email not verified", так как пользователь еще не подтвердил свой email.

## Решение

Изменена логика регистрации таким образом, чтобы:
1. **JWT токены НЕ выдавались** при регистрации
2. Пользователь получал **четкое сообщение** о необходимости подтвердить email
3. Вход в систему возможен **только после верификации email**

## Изменения в бэкенде

### 1. Обновлен `RegisterResponse` DTO

**Файл:** `main-app/src/main/java/online/ityura/springdigitallibrary/dto/response/RegisterResponse.java`

Добавлено поле `message` с инструкцией для пользователя:

```java
@Schema(description = "Сообщение с инструкцией о необходимости подтвердить email", 
        example = "Registration successful! Please check your email and click the verification link to activate your account.")
private String message;
```

### 2. Обновлен `AuthService.register()`

**Файл:** `main-app/src/main/java/online/ityura/springdigitallibrary/service/AuthService.java`

Теперь метод возвращает ответ с сообщением:

```java
return RegisterResponse.builder()
        .userId(user.getId())
        .email(user.getEmail())
        .role(user.getRole())
        .message("Registration successful! Please check your email and click the verification link to activate your account.")
        .build();
```

**Важно:** JWT токены (`accessToken`, `refreshToken`) **НЕ включаются** в ответ при регистрации.

### 3. Обновлена Swagger документация

**Файл:** `main-app/src/main/java/online/ityura/springdigitallibrary/controller/AuthController.java`

Описание endpoint `/api/v1/auth/register` обновлено:

```java
@Operation(
        summary = "Регистрация нового пользователя",
        description = "Создает нового пользователя с ролью USER. После регистрации на указанный email будет отправлено письмо с ссылкой для подтверждения. " +
                "Пользователь должен подтвердить email перед входом в систему. JWT токены НЕ выдаются при регистрации."
)
```

## Новый формат ответа при регистрации

### Успешная регистрация (HTTP 201)

```json
{
  "userId": 1,
  "email": "user@example.com",
  "role": "USER",
  "message": "Registration successful! Please check your email and click the verification link to activate your account."
}
```

**Обратите внимание:** В ответе **НЕТ** полей:
- `accessToken`
- `refreshToken`
- `tokenType`

## Инструкции для фронтенда

### 1. Убрать автоматический логин после регистрации

**КРИТИЧНО:** После успешной регистрации (`POST /api/v1/auth/register`) **НЕ нужно** автоматически вызывать `/api/v1/auth/login`.

### 2. Обработка ответа регистрации

После успешной регистрации:

1. **Показать сообщение пользователю** из поля `message`:
   ```
   "Registration successful! Please check your email and click the verification link to activate your account."
   ```

2. **НЕ сохранять токены** в localStorage/sessionStorage (их нет в ответе)

3. **НЕ устанавливать** состояние "авторизован" в приложении

4. **Показать инструкцию** пользователю:
   - Проверить почту
   - Перейти по ссылке из письма
   - После верификации можно войти в систему

### 3. Поток регистрации (правильный)

```
1. Пользователь заполняет форму регистрации
   ↓
2. POST /api/v1/auth/register
   ↓
3. Получен ответ 201 с message (БЕЗ токенов)
   ↓
4. Показать сообщение: "Проверьте email и подтвердите регистрацию"
   ↓
5. Пользователь переходит по ссылке из письма
   ↓
6. GET /api/v1/auth/verify-email?token={token}
   ↓
7. Email верифицирован
   ↓
8. Пользователь может войти через POST /api/v1/auth/login
```

### 4. Пример обработки на фронтенде

```javascript
// ❌ НЕПРАВИЛЬНО - не делайте так:
async function register(userData) {
  const registerResponse = await fetch('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData)
  });
  const data = await registerResponse.json();
  
  // ❌ НЕ вызывайте login автоматически!
  // await login(userData.email, userData.password);
  
  // ❌ НЕ сохраняйте токены - их нет в ответе!
  // localStorage.setItem('token', data.accessToken);
}

// ✅ ПРАВИЛЬНО:
async function register(userData) {
  const registerResponse = await fetch('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData)
  });
  
  if (registerResponse.ok) {
    const data = await registerResponse.json();
    
    // Показать сообщение пользователю
    showMessage(data.message);
    // или
    showMessage("Registration successful! Please check your email and click the verification link to activate your account.");
    
    // Перенаправить на страницу с инструкцией
    navigateTo('/registration-success');
    
    // НЕ вызывать login!
    // НЕ сохранять токены!
  }
}
```

### 5. Страница успешной регистрации

Рекомендуется создать страницу, которая показывает:

- ✅ Сообщение об успешной регистрации
- 📧 Инструкцию проверить email
- 🔗 Информацию о том, что нужно перейти по ссылке из письма
- ⏳ Возможность запросить повторную отправку письма (если нужно)

### 6. Обработка верификации email

После того, как пользователь перейдет по ссылке из письма:

```javascript
// URL будет: /api/v1/auth/verify-email?token={token}
// или фронтенд может обработать редирект с токеном

async function verifyEmail(token) {
  const response = await fetch(`/api/v1/auth/verify-email?token=${token}`);
  
  if (response.ok) {
    showMessage("Email successfully verified! You can now log in.");
    navigateTo('/login');
  } else {
    showError("Verification failed. Please try again or request a new verification email.");
  }
}
```

### 7. Повторная отправка письма верификации

Если пользователь не получил письмо, можно использовать:

```javascript
async function resendVerificationEmail(email) {
  const response = await fetch('/api/v1/auth/resend-verification', {
    method: 'POST',
    body: JSON.stringify({ email })
  });
  
  if (response.ok) {
    showMessage("Verification email sent successfully. Please check your inbox.");
  }
}
```

## Проверка изменений

### Что должно работать:

1. ✅ Регистрация возвращает ответ БЕЗ токенов
2. ✅ В ответе есть поле `message` с инструкцией
3. ✅ Автоматический вход после регистрации НЕ происходит
4. ✅ Пользователь видит сообщение о необходимости подтвердить email
5. ✅ После верификации email пользователь может войти через `/api/v1/auth/login`

### Что НЕ должно работать:

1. ❌ Автоматический вызов `/api/v1/auth/login` после регистрации
2. ❌ Сохранение токенов из ответа регистрации (их там нет)
3. ❌ Установка состояния "авторизован" после регистрации

## API Endpoints

### Регистрация
- **Endpoint:** `POST /api/v1/auth/register`
- **Ответ:** `RegisterResponse` (БЕЗ токенов, с полем `message`)
- **Статус:** `201 CREATED`

### Верификация email
- **Endpoint:** `GET /api/v1/auth/verify-email?token={token}`
- **Ответ:** `MessageResponse` с сообщением об успехе
- **Статус:** `200 OK`

### Повторная отправка письма
- **Endpoint:** `POST /api/v1/auth/resend-verification`
- **Body:** `{ "email": "user@example.com" }`
- **Ответ:** `MessageResponse`
- **Статус:** `200 OK`

### Вход в систему (после верификации)
- **Endpoint:** `POST /api/v1/auth/login`
- **Ответ:** `LoginResponse` (с токенами `accessToken`, `refreshToken`)
- **Статус:** `200 OK`
- **Ошибка:** `403 FORBIDDEN` если email не верифицирован

## Дополнительные замечания

1. **Безопасность:** Пользователь не может получить доступ к защищенным эндпоинтам без верификации email, даже если каким-то образом получит JWT токен (проверка происходит в `JwtAuthenticationFilter`).

2. **UX:** Рекомендуется на фронтенде:
   - Показывать понятное сообщение после регистрации
   - Предоставить возможность запросить повторную отправку письма
   - Показывать статус верификации (если есть endpoint для проверки)

3. **Тестирование:** При тестировании используйте MailHog для просмотра отправленных писем с токенами верификации.
