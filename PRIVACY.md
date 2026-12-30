# Transcriptor · Privacy policy

[English](#english) · [Русский](#русский) · [Українська](#українська)

[Transcriptor for Chrome](https://chromewebstore.google.com/detail/transcriptor-live-audio-t/fpgdnlmjjocgihdlfkamjogknmbpaoma) · 2.2.1 · 2026-12-30

Publisher and contact · sovenov · [sovenovpr@gmail.com](mailto:sovenovpr@gmail.com)

## English

### What happens on your device

Transcriptor turns speech into text. Clicking its icon opens a window and identifies the chosen tab by its browser ID and, when available, its title. The ID is used in the window's local address. Transcriptor does not keep a browsing log or save the tab title in your sessions.

Pressing Start captures the tab's audio, microphone audio with your permission, or both, depending on your selection. This can include personal conversations and audio from websites. TinyASR processes the audio in memory on your computer. Stop ends capture and finishes processing buffered audio. Transcriptor does not save recordings or transmit audio, transcripts or tab details to the developer or any online recognition service. The site playing the audio may have its own data practices.

### Sessions, security and deletion

Sessions can contain speech text, drafts, timestamps and source labels. These and your preferences are encrypted with AES-256-GCM in the extension's IndexedDB database in this browser profile. A non-extractable key in the same profile lets you reopen them without a password. Anyone who can use that profile can open the sessions. There is no developer backup or key recovery service.

When you first open the updated extension, it imports existing local history, reads back and verifies the encrypted copy, then removes the previous plain-text entry. If verification fails, it retains the original. This does not remove copies from old backups. The history budget is 5 MB. Clear a session or delete it to remove its text. Copies you create using Copy or TXT export are outside this protection. Delete them separately.

### Optional language packs

Recognition works offline using installed models. Only pressing Download for an additional pack requests a file over HTTPS from the [Transcriptor repository](https://github.com/sovenov/Transcriptor_chrome/tree/09af642cc2d59f2d951336ea2391721252f180e0/language-packs) on raw.githubusercontent.com. GitHub receives the IP address, request time, requested file name, which can indicate a language choice, and standard network headers. The request omits cookies and the referrer. [GitHub's privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) describes its handling of these requests.

Only model data is downloaded. Transcriptor checks the size and SHA-256 digest, stores the pack separately in this profile and requests persistent browser storage. You can remove optional packs in Language packs. Local data remains until cleared, removed by the browser or lost with the profile. Uninstalling the extension removes its local data. You can revoke microphone access in browser settings.

### Limited Use

Transcriptor's use and transfer of data obtained from Google APIs complies with the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/limited-use), including its Limited Use requirements. Transcriptor uses data only to provide the transcription features described here. It has no advertising or analytics, does not sell data, and does not use it for credit decisions or model training. The developer cannot read your local sessions. Contact the publisher above with privacy questions.

---

## Русский

### Как обрабатывается звук

Transcriptor преобразует речь в текст. Когда вы нажимаете значок, расширение открывает окно и определяет выбранную вкладку по её идентификатору. Если доступен заголовок вкладки, он виден в окне. Идентификатор используется в локальном адресе окна. Расширение не ведёт журнал посещений и не записывает заголовок вкладки в историю сессий.

После нажатия «Старт» расширение получает звук вкладки, звук микрофона с вашего разрешения или оба потока. Звук может содержать личные разговоры и материалы сайтов. TinyASR обрабатывает его в памяти компьютера. Кнопка «Стоп» завершает захват и запускает обработку остатка звука. Расширение не сохраняет аудиозаписи и не передаёт звук, расшифровки или сведения о вкладке разработчику либо онлайн-сервисам распознавания. Сайт, на котором воспроизводится звук, обрабатывает данные по собственным правилам.

### Хранение и удаление

Сессии содержат текст речи, иногда черновики, время и метки источника. Расширение шифрует сессии и настройки с помощью AES-256-GCM в своей базе IndexedDB в профиле браузера. Ключ хранится в том же профиле, браузер запрещает его экспорт через Web Crypto. Пароль не нужен. Любой, кто может открыть этот профиль, может прочитать историю. У разработчика нет резервной копии и возможности восстановить ключ.

При первом открытии после обновления расширение переносит старую историю, считывает зашифрованную копию и сверяет её содержимое с оригиналом. Прежняя незашифрованная запись удаляется только после успешной проверки. Копии в старых резервных архивах могут сохраниться. Лимит истории — 5 МБ. Текст можно очистить или удалить вместе с сессией. Буфер обмена и выгруженные файлы TXT не защищены этим шифрованием. Их нужно очистить или удалить отдельно.

### Дополнительные языки

Распознавание с установленными моделями работает без интернета. Только после нажатия «Скачать» для дополнительного пакета расширение запрашивает файл по HTTPS из [репозитория Transcriptor](https://github.com/sovenov/Transcriptor_chrome/tree/09af642cc2d59f2d951336ea2391721252f180e0/language-packs) на raw.githubusercontent.com. GitHub получает IP-адрес, время запроса, имя файла, по которому можно определить выбор языка, и стандартные заголовки запроса. Расширение не передаёт cookie и адрес страницы-источника. Подробнее см. [политику GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

Расширение загружает только данные моделей, проверяет размер и SHA-256, сохраняет их отдельно в профиле и запрашивает у браузера постоянное хранение. Удалить пакет можно в разделе «Языковые пакеты». Данные хранятся до очистки пользователем или браузером, удаления расширения либо профиля. Доступ к микрофону можно отозвать в настройках браузера.

### Ограниченное использование

Использование и передача данных, полученных через API Google, соответствуют [правилам Chrome Web Store](https://developer.chrome.com/docs/webstore/program-policies/limited-use), включая требования Limited Use. Данные нужны только для описанных здесь функций расшифровки. В расширении нет рекламы и аналитики. Данные не продаются и не используются для кредитных решений или обучения моделей. У разработчика нет доступа к вашим локальным сессиям. Для вопросов о конфиденциальности используйте контакт в начале страницы.

---

## Українська

### Як обробляється звук

Transcriptor перетворює мовлення на текст. Коли ви натискаєте значок, розширення відкриває вікно і визначає вибрану вкладку за її ідентифікатором. Якщо доступний заголовок вкладки, його видно у вікні. Ідентифікатор використовується в локальній адресі вікна. Розширення не веде журнал відвідувань і не зберігає заголовок вкладки в історії сеансів.

Після натискання «Почати» розширення отримує звук вкладки, звук мікрофона з вашого дозволу або обидва потоки. Звук може містити особисті розмови й матеріали сайтів. TinyASR обробляє його в пам’яті комп’ютера. Коли ви зупиняєте розпізнавання, захоплення звуку припиняється і розширення завершує обробку залишку. Розширення не зберігає аудіозаписів і не передає звук, текст або відомості про вкладку розробнику чи онлайн-сервісам розпізнавання. Сайт, на якому відтворюється звук, обробляє дані за власними правилами.

### Зберігання та видалення

Сеанси містять текст мовлення, іноді чернетки, час і позначки джерела. Розширення шифрує сеанси та налаштування за допомогою AES-256-GCM у власній базі IndexedDB у профілі браузера. Ключ зберігається в тому самому профілі, браузер забороняє його експорт через Web Crypto. Пароль не потрібен. Кожен, хто може відкрити цей профіль, може прочитати історію. У розробника немає резервної копії та можливості відновити ключ.

Під час першого відкриття після оновлення розширення переносить попередню історію, зчитує зашифровану копію та звіряє її вміст з оригіналом. Попередній незашифрований запис видаляється лише після успішної перевірки. Копії в старих резервних архівах можуть залишитися. Ліміт історії становить 5 МБ. Текст можна очистити або видалити разом із сеансом. Це шифрування не захищає буфер обміну та експортовані файли TXT. Їх потрібно очистити або видалити окремо.

### Додаткові мови

Розпізнавання зі встановленими моделями працює без інтернету. Лише після натискання «Завантажити» для додаткового пакета розширення запитує файл через HTTPS із [репозиторію Transcriptor](https://github.com/sovenov/Transcriptor_chrome/tree/09af642cc2d59f2d951336ea2391721252f180e0/language-packs) на raw.githubusercontent.com. GitHub отримує IP-адресу, час запиту, назву файлу, за якою можна визначити вибір мови, та стандартні заголовки запиту. Розширення не надсилає файлів cookie та адреси сторінки-джерела. Докладніше див. [політику GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

Розширення завантажує лише дані моделей, перевіряє розмір і SHA-256, зберігає їх окремо в профілі та запитує у браузера постійне зберігання. Видалити пакет можна в розділі «Мовні пакети». Дані зберігаються до очищення користувачем або браузером, видалення розширення чи профілю. Доступ до мікрофона можна відкликати в налаштуваннях браузера.

### Обмежене використання

Використання й передавання даних, отриманих через API Google, відповідають [правилам Chrome Web Store](https://developer.chrome.com/docs/webstore/program-policies/limited-use), зокрема вимогам Limited Use. Дані потрібні лише для описаних тут функцій транскрипції. У розширенні немає реклами й аналітики. Дані не продаються і не використовуються для кредитних рішень або навчання моделей. Розробник не має доступу до ваших локальних сеансів. Якщо маєте запитання про конфіденційність, скористайтеся контактом на початку сторінки.
