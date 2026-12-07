import type { WeatherInfo } from '../types/parking';

// Open-Meteo weather code mapping to human text and icon names
function getWeatherCondition(code: number): { text: string; icon: string } {
  if (code === 0) return { text: 'Clear Sky', icon: 'sun' };
  if (code >= 1 && code <= 3) return { text: 'Partly Cloudy', icon: 'cloud-sun' };
  if (code >= 45 && code <= 48) return { text: 'Foggy', icon: 'cloud-fog' };
  if (code >= 51 && code <= 67) return { text: 'Rainy', icon: 'cloud-rain' };
  if (code >= 71 && code <= 77) return { text: 'Snowy', icon: 'snowflake' };
  if (code >= 80 && code <= 82) return { text: 'Rain Showers', icon: 'cloud-drizzle' };
  if (code >= 95 && code <= 99) return { text: 'Thunderstorm', icon: 'cloud-lightning' };
  return { text: 'Cloudy', icon: 'cloud' };
}

export async function fetchWeatherForCoords(lat: number, lon: number, locationName: string): Promise<WeatherInfo> {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Weather fetch failed: ${res.statusText}`);
    const data = await res.json();
    const current = data.current;
    const cond = getWeatherCondition(current.weather_code || 0);

    return {
      temperature: Math.round(current.temperature_2m),
      feelsLike: Math.round(current.apparent_temperature),
      condition: cond.text,
      humidity: Math.round(current.relative_humidity_2m),
      windSpeed: Math.round(current.wind_speed_10m),
      icon: cond.icon,
      locationName: locationName,
      lastUpdated: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isCustomLocation: false,
    };
  } catch (error) {
    console.warn('Weather API failed, using fallback weather data', error);
    return {
      temperature: 24,
      feelsLike: 25,
      condition: 'Partly Cloudy',
      humidity: 60,
      windSpeed: 12,
      icon: 'cloud-sun',
      locationName: locationName || 'Smart City Hub',
      lastUpdated: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
  }
}

export async function fetchCityCoords(cityName: string): Promise<{ lat: number; lon: number; name: string } | null> {
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.results && data.results.length > 0) {
      const first = data.results[0];
      return {
        lat: first.latitude,
        lon: first.longitude,
        name: `${first.name}${first.admin1 ? ', ' + first.admin1 : ''}`,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchUserLocationWeather(defaultLocation = 'San Francisco, CA'): Promise<WeatherInfo> {
  return new Promise((resolve) => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lon = position.coords.longitude;
          
          // Try reverse geocoding via Open-Meteo / BigDataCloud
          let placeName = 'Detected Location';
          try {
            const geoRes = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`);
            if (geoRes.ok) {
              const geoData = await geoRes.json();
              placeName = geoData.city || geoData.locality || geoData.principalSubdivision || 'Detected Location';
            }
          } catch {
            placeName = `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;
          }

          const weather = await fetchWeatherForCoords(lat, lon, placeName);
          resolve(weather);
        },
        async () => {
          // Permission denied or error - fallback to default city
          const cityData = await fetchCityCoords(defaultLocation);
          if (cityData) {
            const weather = await fetchWeatherForCoords(cityData.lat, cityData.lon, cityData.name);
            resolve(weather);
          } else {
            const weather = await fetchWeatherForCoords(37.7749, -122.4194, defaultLocation);
            resolve(weather);
          }
        },
        { timeout: 8000 }
      );
    } else {
      fetchCityCoords(defaultLocation).then(async (cityData) => {
        if (cityData) {
          const weather = await fetchWeatherForCoords(cityData.lat, cityData.lon, cityData.name);
          resolve(weather);
        } else {
          const weather = await fetchWeatherForCoords(37.7749, -122.4194, defaultLocation);
          resolve(weather);
        }
      });
    }
  });
}
