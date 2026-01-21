// Environmental data fetching service
// Uses Open-Meteo API (free, no API key required) for weather data

interface WeatherData {
  temperature: number;
  humidity: number;
  pressure: number;
  weatherDescription: string;
}

interface AirQualityData {
  airQualityIndex: number;
  pm25: number;
  pm10: number;
}

interface GeoLocation {
  latitude: number;
  longitude: number;
}

// Get coordinates for a city using Open-Meteo geocoding
async function getCoordinates(city: string): Promise<GeoLocation | null> {
  try {
    const response = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
    );
    
    if (!response.ok) {
      console.error("Geocoding failed:", response.status);
      return null;
    }
    
    const data = await response.json();
    
    if (!data.results || data.results.length === 0) {
      console.error("City not found:", city);
      return null;
    }
    
    return {
      latitude: data.results[0].latitude,
      longitude: data.results[0].longitude,
    };
  } catch (error) {
    console.error("Error fetching coordinates:", error);
    return null;
  }
}

// Get weather data from Open-Meteo
async function getWeatherData(location: GeoLocation): Promise<WeatherData | null> {
  try {
    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,relative_humidity_2m,pressure_msl,weather_code&timezone=auto`
    );
    
    if (!response.ok) {
      console.error("Weather fetch failed:", response.status);
      return null;
    }
    
    const data = await response.json();
    const current = data.current;
    
    // Map WMO weather codes to descriptions
    const weatherDescriptions: Record<number, string> = {
      0: "Clear sky",
      1: "Mainly clear",
      2: "Partly cloudy",
      3: "Overcast",
      45: "Foggy",
      48: "Depositing rime fog",
      51: "Light drizzle",
      53: "Moderate drizzle",
      55: "Dense drizzle",
      61: "Slight rain",
      63: "Moderate rain",
      65: "Heavy rain",
      71: "Slight snow fall",
      73: "Moderate snow fall",
      75: "Heavy snow fall",
      80: "Slight rain showers",
      81: "Moderate rain showers",
      82: "Violent rain showers",
      95: "Thunderstorm",
      96: "Thunderstorm with slight hail",
      99: "Thunderstorm with heavy hail",
    };
    
    return {
      temperature: current.temperature_2m,
      humidity: current.relative_humidity_2m,
      pressure: current.pressure_msl,
      weatherDescription: weatherDescriptions[current.weather_code] || "Unknown",
    };
  } catch (error) {
    console.error("Error fetching weather:", error);
    return null;
  }
}

// Get air quality data from Open-Meteo
async function getAirQualityData(location: GeoLocation): Promise<AirQualityData | null> {
  try {
    const response = await fetch(
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${location.latitude}&longitude=${location.longitude}&current=us_aqi,pm10,pm2_5&timezone=auto`
    );
    
    if (!response.ok) {
      console.error("Air quality fetch failed:", response.status);
      return null;
    }
    
    const data = await response.json();
    const current = data.current;
    
    return {
      airQualityIndex: current.us_aqi || 0,
      pm25: current.pm2_5 || 0,
      pm10: current.pm10 || 0,
    };
  } catch (error) {
    console.error("Error fetching air quality:", error);
    return null;
  }
}

export interface EnvironmentalFetchResult {
  city: string;
  temperature: number | null;
  humidity: number | null;
  pressure: number | null;
  weatherDescription: string | null;
  airQualityIndex: number | null;
  pm25: number | null;
  pm10: number | null;
}

export async function fetchEnvironmentalData(city: string): Promise<EnvironmentalFetchResult | null> {
  const location = await getCoordinates(city);
  
  if (!location) {
    return null;
  }
  
  const [weather, airQuality] = await Promise.all([
    getWeatherData(location),
    getAirQualityData(location),
  ]);
  
  return {
    city,
    temperature: weather?.temperature ?? null,
    humidity: weather?.humidity ?? null,
    pressure: weather?.pressure ?? null,
    weatherDescription: weather?.weatherDescription ?? null,
    airQualityIndex: airQuality?.airQualityIndex ?? null,
    pm25: airQuality?.pm25 ?? null,
    pm10: airQuality?.pm10 ?? null,
  };
}
