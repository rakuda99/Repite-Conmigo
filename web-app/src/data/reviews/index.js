import greetings from './review_greetings.json';
import politeness from './review_politeness.json';
import articles from './review_articles.json';
import numbers from './review_numbers.json';
import verbs from './review_verbs.json';
import family from './review_family.json';
import adjectives from './review_adjectives.json';
import food from './review_food.json';
import cafe from './review_cafe.json';
import home from './review_home.json';
import places from './review_places.json';
import prepositions from './review_prepositions.json';
import directions from './review_directions.json';
import time from './review_time.json';
import weather from './review_weather.json';
import questions from './review_questions.json';
import routine from './review_routine.json';
import past from './review_past.json';
import plans from './review_plans.json';
import clothes from './review_clothes.json';
import health from './review_health.json';
import animals from './review_animals.json';
import work from './review_work.json';
import travel from './review_travel.json';

const REVIEWS = {
  'greetings:0': greetings,
  'greetings:1': greetings,
  'politeness:0': politeness,
  'politeness:1': politeness,
  'articles:0': articles,
  'articles:1': articles,
  'numbers:0': numbers,
  'numbers:1': numbers,
  'verbs:0': verbs,
  'verbs:1': verbs,
  'family:0': family,
  'family:1': family,
  'adjectives:0': adjectives,
  'adjectives:1': adjectives,
  'food:0': food,
  'food:1': food,
  'cafe:0': cafe,
  'cafe:1': cafe,
  'home:0': home,
  'home:1': home,
  'places:0': places,
  'places:1': places,
  'prepositions:0': prepositions,
  'prepositions:1': prepositions,
  'directions:0': directions,
  'directions:1': directions,
  'time:0': time,
  'time:1': time,
  'weather:0': weather,
  'weather:1': weather,
  'questions:0': questions,
  'questions:1': questions,
  'routine:0': routine,
  'routine:1': routine,
  'past:0': past,
  'past:1': past,
  'plans:0': plans,
  'plans:1': plans,
  'clothes:0': clothes,
  'clothes:1': clothes,
  'health:0': health,
  'health:1': health,
  'animals:0': animals,
  'animals:1': animals,
  'work:0': work,
  'work:1': work,
  'travel:0': travel,
  'travel:1': travel,
};

export const reviewFor = (unitId, lessonIndex) => {
  const bare = String(unitId || '').replace(/^plan_/, '');
  const idx = Number(lessonIndex);
  if (!bare || !Number.isFinite(idx)) return null;
  return REVIEWS[`${bare}:${idx}`] || null;
};

export default REVIEWS;
