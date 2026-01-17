# Требования для фронтенда: Отображение сообщения об успешной оплате

## Описание задачи

После успешной оплаты книги через Stripe, пользователь перенаправляется на страницу книги. На этой странице должно отображаться сообщение об успешной оплате, как показано на прикрепленном скриншоте.

## Технические детали

### Редирект после оплаты

Бэкенд выполняет редирект на страницу книги со следующими query параметрами:

**URL формата:**
```
/books/{bookId}?payment={status}&session_id={sessionId}
```

или

```
/books/{bookId}?payment={status}
```

### Возможные значения параметра `payment`:

1. **`success`** - Платеж успешно завершен и подтвержден
2. **`pending`** - Платеж обрабатывается (ожидается подтверждение от webhook)
3. **`cancelled`** - Платеж был отменен пользователем

### Параметр `session_id` (опциональный):
- ID сессии Stripe для отслеживания платежа

## Требования к реализации

### 1. Проверка query параметров при загрузке страницы

При загрузке страницы книги (`/books/{bookId}`) необходимо:

- Проверить наличие query параметра `payment`
- Определить статус платежа на основе значения параметра
- Отобразить соответствующее сообщение пользователю

### 2. Отображение сообщений

#### 2.1. Успешная оплата (`payment=success`)

**Требования:**
- Отобразить зеленый баннер с сообщением об успешной оплате
- Текст сообщения: **"Оплата прошла успешно! Теперь вы можете скачать книгу."**
- Баннер должен быть виден сразу после загрузки страницы
- Баннер должен располагаться под кнопкой "Назад" и над информацией о книге
- Стиль: зеленый фон, белый или темный текст (на усмотрение дизайнера)

**Визуальное представление (из скриншота):**
- Зеленый баннер
- Текст: "Оплата прошла успешно! Теперь вы можете скачать книгу."
- Расположение: между кнопкой "Назад" и деталями книги

#### 2.2. Платеж обрабатывается (`payment=pending`)

**Требования:**
- Отобразить информационный баннер (желтый/синий)
- Текст сообщения: **"Платеж обрабатывается. Пожалуйста, подождите подтверждения. Вы сможете скачать книгу после подтверждения платежа."**
- Можно добавить индикатор загрузки или анимацию

#### 2.3. Платеж отменен (`payment=cancelled`)

**Требования:**
- Отобразить предупреждающий баннер (оранжевый/желтый)
- Текст сообщения: **"Оплата была отменена. Вы можете попробовать снова позже."**

### 3. Очистка URL после отображения

**Рекомендация:**
- После отображения сообщения удалить query параметры из URL
- Это можно сделать через `history.replaceState()` или `router.replace()` (в зависимости от используемого роутера)
- Цель: очистить URL от служебных параметров после их обработки

**Пример для React Router:**
```javascript
// После отображения сообщения
const location = useLocation();
const navigate = useNavigate();

useEffect(() => {
  if (location.search.includes('payment=')) {
    // Отобразить сообщение
    // ...
    
    // Очистить URL через 3-5 секунд или сразу после рендера
    const timer = setTimeout(() => {
      navigate(location.pathname, { replace: true });
    }, 5000); // или сразу
    
    return () => clearTimeout(timer);
  }
}, [location]);
```

### 4. Автоматическое скрытие сообщения (опционально)

**Рекомендация:**
- Сообщение может автоматически скрываться через 5-10 секунд
- Или оставаться видимым до тех пор, пока пользователь не закроет его вручную (кнопка "×")
- Или оставаться видимым до перезагрузки страницы

### 5. Состояние компонента

**Рекомендации по управлению состоянием:**

- Использовать локальное состояние компонента для отображения/скрытия баннера
- Или использовать глобальное состояние (Redux, Zustand, Context API) если требуется сохранять сообщение между переходами

**Пример структуры состояния:**
```typescript
interface PaymentMessageState {
  show: boolean;
  type: 'success' | 'pending' | 'cancelled' | null;
  message: string;
}
```

## Пример реализации (псевдокод)

```typescript
// В компоненте страницы книги
const BookPage = () => {
  const { bookId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [paymentMessage, setPaymentMessage] = useState<{
    type: 'success' | 'pending' | 'cancelled' | null;
    message: string;
  }>({ type: null, message: '' });

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const paymentStatus = params.get('payment');
    const sessionId = params.get('session_id');

    if (paymentStatus) {
      let message = '';
      let type: 'success' | 'pending' | 'cancelled' = 'success';

      switch (paymentStatus) {
        case 'success':
          message = 'Оплата прошла успешно! Теперь вы можете скачать книгу.';
          type = 'success';
          break;
        case 'pending':
          message = 'Платеж обрабатывается. Пожалуйста, подождите подтверждения. Вы сможете скачать книгу после подтверждения платежа.';
          type = 'pending';
          break;
        case 'cancelled':
          message = 'Оплата была отменена. Вы можете попробовать снова позже.';
          type = 'cancelled';
          break;
      }

      setPaymentMessage({ type, message });

      // Очистить URL через 5 секунд
      const timer = setTimeout(() => {
        navigate(location.pathname, { replace: true });
        setPaymentMessage({ type: null, message: '' });
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [location, navigate]);

  return (
    <div>
      {/* Кнопка "Назад" */}
      <BackButton />
      
      {/* Баннер с сообщением об оплате */}
      {paymentMessage.type && (
        <PaymentBanner 
          type={paymentMessage.type}
          message={paymentMessage.message}
          onClose={() => setPaymentMessage({ type: null, message: '' })}
        />
      )}

      {/* Детали книги */}
      <BookDetails bookId={bookId} />
    </div>
  );
};
```

## Компонент PaymentBanner (пример)

```typescript
interface PaymentBannerProps {
  type: 'success' | 'pending' | 'cancelled';
  message: string;
  onClose?: () => void;
}

const PaymentBanner: React.FC<PaymentBannerProps> = ({ type, message, onClose }) => {
  const getBannerStyles = () => {
    switch (type) {
      case 'success':
        return {
          backgroundColor: '#4CAF50', // зеленый
          color: '#ffffff',
        };
      case 'pending':
        return {
          backgroundColor: '#FFC107', // желтый
          color: '#000000',
        };
      case 'cancelled':
        return {
          backgroundColor: '#FF9800', // оранжевый
          color: '#ffffff',
        };
    }
  };

  return (
    <div 
      style={{
        ...getBannerStyles(),
        padding: '16px',
        margin: '16px 0',
        borderRadius: '4px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}
    >
      <span>{message}</span>
      {onClose && (
        <button onClick={onClose} style={{ marginLeft: '16px' }}>
          ×
        </button>
      )}
    </div>
  );
};
```

## Тестирование

### Сценарии для тестирования:

1. **Успешная оплата:**
   - Перейти на `/books/1?payment=success`
   - Проверить отображение зеленого баннера с сообщением
   - Проверить очистку URL после истечения таймера

2. **Платеж обрабатывается:**
   - Перейти на `/books/1?payment=pending`
   - Проверить отображение информационного баннера

3. **Платеж отменен:**
   - Перейти на `/books/1?payment=cancelled`
   - Проверить отображение предупреждающего баннера

4. **Без параметров:**
   - Перейти на `/books/1` (без query параметров)
   - Убедиться, что баннер не отображается

5. **Очистка URL:**
   - После отображения сообщения проверить, что URL очищен от query параметров

## Дополнительные рекомендации

1. **Accessibility:**
   - Использовать ARIA-атрибуты для баннеров (`role="alert"` для важных сообщений)
   - Обеспечить достаточный контраст текста и фона

2. **Анимация:**
   - Можно добавить плавное появление/исчезновение баннера
   - Использовать CSS transitions или библиотеки анимаций

3. **Мобильная версия:**
   - Убедиться, что баннер корректно отображается на мобильных устройствах
   - Адаптировать размеры и отступы

4. **Интеграция с существующим кодом:**
   - Проверить, нет ли конфликтов с существующими системами уведомлений
   - Убедиться, что сообщение не дублируется с другими уведомлениями

## Связанные файлы бэкенда

- `PaymentController.java` - метод `paymentSuccess()` (строки 187-265)
- Редирект выполняется на строке 232: `frontendUrl + "/books/" + bookId + queryParams`

## Примечания

- Бэкенд передает статус платежа через query параметр `payment`
- Статус `success` означает, что платеж подтвержден и пользователь может скачать книгу
- Статус `pending` означает, что платеж обрабатывается (может потребоваться время для подтверждения через webhook)
- После успешной оплаты кнопка "Скачать PDF" должна стать активной (если она была неактивна до оплаты)
