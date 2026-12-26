const form = document.querySelector("#search-form");
const cityInput = document.querySelector("#city-input");
const statusElement = document.querySelector("#status");
const weatherElement = document.querySelector("#weather");

const weatherCodes = {
  0: "Clear sky",
  1: "Mostly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  80: "Rain showers",
  81: "Rain showers",
  82: "Heavy rain showers",
  95: "Thunderstorm",
  96: "Thunderstorm with hail",
  99: "Thunderstorm with hail"
};

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`The weather service returned an error (${response.status}).`);
  }
  return response.json();
}

function setStatus(message = "", isError = false) {
  statusElement.textContent = message;
  statusElement.classList.toggle("error", isError);
}

function windDirection(degrees) {
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return directions[Math.round(degrees / 45) % 8];
}

async function getWeather(city) {
  setStatus("Loading weather...");
  weatherElement.hidden = true;

  try {
    const geocodeUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
    const geocode = await fetchJson(geocodeUrl);

    if (!geocode.results?.length) {
      throw new Error(`No location found for "${city}". Check the spelling and try again.`);
    }

    const place = geocode.results[0];
    const forecastUrl = new URL("https://api.open-meteo.com/v1/forecast");
    forecastUrl.search = new URLSearchParams({
      latitude: place.latitude,
      longitude: place.longitude,
      current: "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m",
      timezone: "auto"
    });

    const weather = await fetchJson(forecastUrl);
    const current = weather.current;

    if (!current) {
      throw new Error("The weather service did not return current conditions.");
    }

    const units = weather.current_units;
    const locationParts = [place.name, place.admin1, place.country].filter(Boolean);
    document.querySelector("#location").textContent = [...new Set(locationParts)].join(", ");
    document.querySelector("#time").textContent = new Date(`${current.time}`).toLocaleString([], {
      weekday: "long",
      hour: "numeric",
      minute: "2-digit"
    });
    document.querySelector("#temperature").textContent = `${Math.round(current.temperature_2m)}${units.temperature_2m}`;
    document.querySelector("#feels-like").textContent = `Feels like ${Math.round(current.apparent_temperature)}${units.apparent_temperature}`;
    document.querySelector("#humidity").textContent = `${current.relative_humidity_2m}${units.relative_humidity_2m}`;
    document.querySelector("#wind").textContent = `${Math.round(current.wind_speed_10m)} ${units.wind_speed_10m}`;
    document.querySelector("#wind-direction").textContent = `Direction ${windDirection(current.wind_direction_10m)} (${Math.round(current.wind_direction_10m)}°)`;
    document.querySelector("#precipitation").textContent = `${current.precipitation} ${units.precipitation}`;
    document.querySelector("#condition").textContent = weatherCodes[current.weather_code] ?? "Current conditions";

    setStatus();
    weatherElement.hidden = false;
  } catch (error) {
    setStatus(error instanceof TypeError
      ? "Unable to connect to the weather service. Check your network connection."
      : error.message,
    true);
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (city) getWeather(city);
});

getWeather("London");
