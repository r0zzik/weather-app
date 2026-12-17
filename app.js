const cityNameEl = document.getElementById('city-name');
const weatherDescEl = document.getElementById('weather-desc');
const weatherTempEl = document.getElementById('weather-temp');
const weatherWindEl = document.getElementById('weather-wind');
const weatherFeelsEl = document.getElementById('weather-feels');
const statusTextEl = document.getElementById('status-text');

// Форма поиска и поле ввода
const searchForm = document.getElementById('search-form');
const cityInput = document.getElementById('city-input');

// Избранные города (localStorage)
const favBtn = document.getElementById('fav-btn');
const favoritesListEl = document.getElementById('favorites-list');

// Словарь расшифровки кодов погоды от сервера (WMO weather codes)
const weatherCodes = {
    0: 'Ясно ☀️',
    1: 'Преимущественно ясно 🌤',
    2: 'Переменная облачность ⛅',
    3: 'Пасмурно ☁️',
    45: 'Туман 🌫',
    48: 'Изморозь 🌫',
    51: 'Морось 🌦',
    61: 'Небольшой дождь 🌧',
    63: 'Дождь 🌧',
    65: 'Сильный дождь 🌧',
    71: 'Небольшой снег 🌨',
    73: 'Снег ❄️',
    75: 'Сильный снегопад ❄️',
    80: 'Ливень 🌦',
    85: 'Снегопад 🌨',
    95: 'Гроза ⛈'
};

// Главная функция: получает город и обновляет карточку
// async перед function - будем ждать ответ от сервера
async function getWeather(city) {
    try {
        statusTextEl.hidden = false;
        statusTextEl.textContent = 'Загружаем погоду...';

        // 1. Запрашиваем координаты города
        const geoHost = 'https://' + 'geocoding-api.' + 'open-meteo.com';
        const geoUrl = geoHost + '/v1/search?name=' + encodeURIComponent(city) + '&count=1&language=ru';
        // fetch() - отправляет запрос, await - ждет ответа сервера
        const geoResponse = await fetch(geoUrl);
        // Переводим ответ сервера из строки в объект (.json())
        const geoData = await geoResponse.json();

        // Если сервер не нашёл такой город (нет массива results)
        if(!geoData.results || geoData.results.length === 0) {
            statusTextEl.textContent = 'Город не найден. Попробуйте другое название.';
            return;
        }

        // берём первый найденный город
        const place = geoData.results[0];

        // 2. По координатам (place.latitude и place.longitude) запрашиваем текущую погоду
        const apiHost = 'https://' + 'api.' + 'open-meteo.com';
        const weatherUrl = `${apiHost}/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m`;
        const weatherResponse = await fetch(weatherUrl);
        const weatherData = await weatherResponse.json();

        // объект с текущей погодой
        const current = weatherData.current;

        // 3. Подставляем данные в карточку на странице
        cityNameEl.textContent = place.name;
        currentCity = place.name;
        updateFavBtn();

        const fullDesc = weatherCodes[current.weather_code] || 'Облачно ☁️';
        const parts = fullDesc.split(' ');
        const icon = parts.pop();
        const textDesc = parts.join(' ');

        weatherTempEl.innerHTML = `<span>${Math.round(current.temperature_2m)}°</span><span class="weather-info__icon">${icon}</span>`;
        weatherDescEl.textContent = textDesc;
        
        weatherFeelsEl.textContent = `${Math.round(current.apparent_temperature)}°`;
        weatherWindEl.textContent = `${Math.round(current.wind_speed_10m)} км/ч`;

        // Меняем фон страницы в зависимости от кода погоды
        document.body.className = '';
        const code = current.weather_code;
        if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
            document.body.classList.add('is-snowy');
        } else if (code >= 51) {
            document.body.classList.add('is-rainy');
        } else if (code >= 2) {
            document.body.classList.add('is-cloudy');
        }

        // прячем текст загрузки
        statusTextEl.hidden = true;
        
    } catch (error) {
        // Если пропал интернет или сервер недоступен
        statusTextEl.hidden = false;
        statusTextEl.textContent = 'Ошибка сети. Проверьте подключение к интернету.';
    }
}

// Запускаем при открытии страницы
getWeather('Новосибирск');

// Ждём отправки формы (клик по кнопке «Найти» или нажатие Enter)
searchForm.addEventListener('submit', (e) => {
    // запрещаем странице перезагружаться
    e.preventDefault();
    // берём текст из поля и убираем лишние пробелы
    const city = cityInput.value.trim();
    // если поле пустое — ничего не делаем
    if (!city) return;
    // погода для нового города
    getWeather(city);
    // очищаем поле ввода
    cityInput.value = '';
})


// Избранные города (localStorage)
let currentCity = 'Новосибирск';
let favorites = JSON.parse(localStorage.getItem('weather_favs')) || ['Новосибирск', 'Москва'];

// Меняем вид звёздочки: ★ если город сохранён, ☆ если нет
function updateFavBtn() {
    favBtn.textContent = favorites.includes(currentCity) ? '★' : '☆';
}

// Рисуем кнопки-чипсы сохранённых городов внизу карточки
function renderFavorites() {
    favoritesListEl.innerHTML = favorites
        .map(city => `<button type="button" class="fav-chip" data-city="${city}">${city}</button>`)
        .join('');
}

// Клик по звёздочке: добавляем или убираем текущий город из списка
favBtn.addEventListener('click', () => {
    if (favorites.includes(currentCity)) {
        favorites = favorites.filter(c => c !== currentCity);
    } else {
        favorites.push(currentCity);
    }
    localStorage.setItem('weather_favs', JSON.stringify(favorites));
    updateFavBtn();
    renderFavorites();
});

// Клик по любому городу в списке избранного — сразу загружаем его погоду
favoritesListEl.addEventListener('click', (e) => {
    const chip = e.target.closest('.fav-chip');
    if (chip) getWeather(chip.dataset.city);
});

renderFavorites();