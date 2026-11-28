import type { Localized } from './types';

export const authCopy = {
  'auth.brandSideTitle': { ru: 'Обучение, которое можно проверить.', uz: 'Tekshirish mumkin bo‘lgan ta’lim.', en: 'Learning you can verify.' },
  'auth.brandSideBody': {
    ru: 'Каждый ответ, исправление и проект оставляют доказательство понимания.',
    uz: 'Har bir javob, tuzatish va loyiha tushunishning isbotini qoldiradi.',
    en: 'Every answer, correction, and project leaves proof of understanding.',
  },
  'auth.signIn.title': { ru: 'Вход в аккаунт', uz: 'Hisobga kirish', en: 'Sign in' },
  'auth.signIn.subtitle': { ru: 'Продолжите с того места, где остановились.', uz: 'To‘xtagan joyingizdan davom eting.', en: 'Continue where you left off.' },
  'auth.signIn.email': { ru: 'Электронная почта', uz: 'Elektron pochta', en: 'Email' },
  'auth.signIn.password': { ru: 'Пароль', uz: 'Parol', en: 'Password' },
  'auth.password.show': { ru: 'Показать пароль', uz: 'Parolni ko‘rsatish', en: 'Show password' },
  'auth.password.hide': { ru: 'Скрыть пароль', uz: 'Parolni yashirish', en: 'Hide password' },
  'auth.signIn.remember': { ru: 'Запомнить email', uz: 'Emailni eslab qol', en: 'Remember my email' },
  'auth.signIn.forgot': { ru: 'Забыли пароль?', uz: 'Parolni unutdingizmi?', en: 'Forgot password?' },
  'auth.signIn.submit': { ru: 'Войти', uz: 'Kirish', en: 'Sign in' },
  'auth.signIn.noAccount': { ru: 'Нет аккаунта?', uz: 'Hisobingiz yo‘qmi?', en: 'No account?' },
  'auth.signIn.create': { ru: 'Зарегистрируйтесь', uz: 'Ro‘yxatdan o‘ting', en: 'Create one' },

  'auth.signUp.title': { ru: 'Создать аккаунт', uz: 'Hisob yaratish', en: 'Create an account' },
  'auth.signUp.subtitle': { ru: 'Выберите направление после входа.', uz: 'Kirgandan so‘ng yo‘nalish tanlang.', en: 'Choose your direction after signing in.' },
  'auth.signUp.firstName': { ru: 'Имя', uz: 'Ism', en: 'First name' },
  'auth.signUp.lastName': { ru: 'Фамилия', uz: 'Familiya', en: 'Last name' },
  'auth.signUp.confirmPassword': { ru: 'Подтвердите пароль', uz: 'Parolni tasdiqlang', en: 'Confirm password' },
  'auth.signUp.agree': {
    ru: 'Я принимаю условия использования и политику конфиденциальности.',
    uz: 'Foydalanish shartlari va maxfiylik siyosatiga roziman.',
    en: 'I accept the terms of use and privacy policy.',
  },
  'auth.signUp.submit': { ru: 'Создать аккаунт', uz: 'Hisob yaratish', en: 'Create account' },
  'auth.signUp.haveAccount': { ru: 'Уже есть аккаунт?', uz: 'Hisobingiz bormi?', en: 'Already have an account?' },

  'auth.forgot.title': { ru: 'Восстановление пароля', uz: 'Parolni tiklash', en: 'Reset your password' },
  'auth.forgot.subtitle': {
    ru: 'Отправьте адрес учётной записи. Сервер пришлёт ссылку для восстановления.',
    uz: 'Hisob manzilini yuboring. Server tiklash havolasini yuboradi.',
    en: 'Enter your account email. The server will send a reset link.',
  },
  'auth.forgot.submit': { ru: 'Отправить ссылку', uz: 'Havola yuborish', en: 'Send reset link' },
  'auth.forgot.sent': {
    ru: 'Если аккаунт существует, инструкция отправлена на почту.',
    uz: 'Agar hisob mavjud bo‘lsa, ko‘rsatmalar pochtaga yuborildi.',
    en: 'If the account exists, instructions have been emailed.',
  },

  'auth.reset.title': { ru: 'Новый пароль', uz: 'Yangi parol', en: 'New password' },
  'auth.reset.subtitle': {
    ru: 'Укажите новый пароль. Токен из письма подтвердит запрос.',
    uz: 'Yangi parol kiriting. Xatdagi token so‘rovni tasdiqlaydi.',
    en: 'Choose a new password. The token from your email confirms the request.',
  },
  'auth.reset.submit': { ru: 'Сохранить пароль', uz: 'Parolni saqlash', en: 'Save password' },
  'auth.reset.success': { ru: 'Пароль обновлён. Войдите снова.', uz: 'Parol yangilandi. Qayta kiring.', en: 'Password updated. Sign in again.' },

  'auth.verify.title': { ru: 'Подтвердите почту', uz: 'Pochtani tasdiqlang', en: 'Verify your email' },
  'auth.verify.subtitle': {
    ru: 'Подтвердите адрес по ссылке из письма или запросите новую ссылку.',
    uz: 'Xatdagi havola orqali manzilni tasdiqlang yoki yangi havola so‘rang.',
    en: 'Confirm your address with the link from your email, or request a new link.',
  },
  'auth.verify.resendHint': {
    ru: 'Если ссылка не сработала, войдите в аккаунт и запросите новое письмо.',
    uz: 'Havola ishlamasa, hisobga kiring va yangi xat so‘rang.',
    en: 'If the link did not work, sign in and request a new message.',
  },
  'auth.verify.signInToResend': {
    ru: 'Повторная отправка доступна после входа в учётную запись.',
    uz: 'Qayta yuborish hisobga kirgandan keyin mavjud.',
    en: 'Resending is available after you sign in.',
  },
  'auth.verify.working': { ru: 'Проверяем ссылку…', uz: 'Havola tekshirilmoqda…', en: 'Checking the link…' },
  'auth.verify.success': { ru: 'Почта подтверждена.', uz: 'Pochta tasdiqlandi.', en: 'Email verified.' },
  'auth.verify.resend': { ru: 'Отправить письмо повторно', uz: 'Xatni qayta yuborish', en: 'Resend email' },
  'auth.verify.sent': { ru: 'Письмо отправлено повторно.', uz: 'Xat qayta yuborildi.', en: 'Verification email resent.' },
  'auth.error.invalidCredentials': { ru: 'Неверная почта или пароль.', uz: 'Pochta yoki parol noto‘g‘ri.', en: 'Invalid email or password.' },
  'auth.error.emailExists': { ru: 'Этот адрес уже занят.', uz: 'Bu manzil allaqachon ishlatilgan.', en: 'This email is already registered.' },
  'auth.error.weakPassword': { ru: 'Пароль слишком простой.', uz: 'Parol juda oddiy.', en: 'Password is too weak.' },
  'auth.error.mismatch': { ru: 'Пароли не совпадают.', uz: 'Parollar mos kelmadi.', en: 'Passwords do not match.' },
  'auth.error.invalidEmail': { ru: 'Введите корректный адрес почты.', uz: 'To‘g‘ri pochta manzilini kiriting.', en: 'Enter a valid email address.' },
  'auth.error.required': { ru: 'Заполните это поле.', uz: 'Bu maydonni to‘ldiring.', en: 'This field is required.' },
  'auth.error.tokenMissing': {
    ru: 'В ссылке нет токена. Запросите новое письмо.',
    uz: 'Havolada token yo‘q. Yangi xat so‘rang.',
    en: 'The link has no token. Request a new email.',
  },
  'auth.error.requestFailed': {
    ru: 'Сервер отклонил запрос. Проверьте данные и попробуйте снова.',
    uz: 'Server so‘rovni rad etdi. Ma’lumotlarni tekshirib, qayta urining.',
    en: 'The server rejected the request. Check your details and try again.',
  },
  'auth.error.network': { ru: 'Сервер не отвечает. Попробуйте ещё раз.', uz: 'Server javob bermayapti. Qayta urining.', en: 'Server is not responding. Try again.' },
} satisfies Record<string, Localized>;
