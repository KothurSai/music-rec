import React from 'react';

const weatherIcons = {
  'clear sky': '☀️',
  'few clouds': '⛅',
  'scattered clouds': '☁️',
  'broken clouds': '☁️',
  'shower rain': '🌦️',
  'rain': '🌧️',
  'thunderstorm': '⛈️',
  'snow': '❄️',
  'mist': '🌫️',
  'haze': '🌫️',
  'fog': '🌫️',
  'dust': '🌪️',
  'smoke': '🌫️',
  'sand': '🌪️',
  'ash': '🌋',
  'squall': '🌬️',
  'tornado': '🌪️',
};

const getWeatherIcon = (description) => {
  return weatherIcons[description.toLowerCase()] || '🌤️';
};

export default function WeatherDisplay({ moodData }) {
  const { weather, mood } = moodData;
  const { city: location, temp: temperature, description } = weather;

  return (
    <div className="weather-display fade-up">
      <div className="weather-info">
        <div className="weather-icon bounce-in">{getWeatherIcon(description)}</div>
        <div className="weather-details">
          <h3>{location}</h3>
          <p className="temperature">{temperature}°C</p>
          <p className="description">{description}</p>
        </div>
      </div>
      <div className="weather-mood">
        <span>→</span>
        <span className="mood-badge">{mood}</span>
      </div>
    </div>
  );
}