import review_greetings from './review_greetings.json';
import review_politeness from './review_politeness.json';
import review_articles from './review_articles.json';
import review_numbers from './review_numbers.json';
import review_verbs from './review_verbs.json';
import review_adjectives from './review_adjectives.json';
import review_prepositions from './review_prepositions.json';
import review_plans from './review_plans.json';
import review_time from './review_time.json';
import review_questions from './review_questions.json';
import review_animals from './review_animals.json';
import review_directions from './review_directions.json';
import review_weather from './review_weather.json';
import review_clothes from './review_clothes.json';
import review_health from './review_health.json';
import review_work from './review_work.json';
import review_travel from './review_travel.json';
import review_home from './review_home.json';
import review_family from './review_family.json';
import review_routine from './review_routine.json';
import review_cafe from './review_cafe.json';
import review_places from './review_places.json';
import review_v_703758 from './review_v_703758.json';
import review_v_805389 from './review_v_805389.json';
import review_v_512077 from './review_v_512077.json';
import review_v_944590 from './review_v_944590.json';
import review_v_584845 from './review_v_584845.json';
import review_v_713294 from './review_v_713294.json';
import review_v_027982 from './review_v_027982.json';
import review_v_918862 from './review_v_918862.json';
import review_v_487501 from './review_v_487501.json';
import review_v_405582 from './review_v_405582.json';
import review_v_510478 from './review_v_510478.json';
import review_v_562445 from './review_v_562445.json';
import review_v_620109 from './review_v_620109.json';
import review_v_143310 from './review_v_143310.json';

/** clip id -> its review clip */
const BY_CLIP = {
  '7710295362967276814': review_greetings,
  '7712466989918244109': review_politeness,
  '7710616330394701086': review_articles,
  '7706625563795950862': review_numbers,
  '7710954479260044557': review_verbs,
  '7710616203189816590': review_adjectives,
  '7710616650705390862': review_prepositions,
  '7712096000747293966': review_plans,
  '7708382042664209678': review_time,
  '7706949323409476877': review_questions,
  '7711422258962500878': review_animals,
  '7707689521525165325': review_directions,
  '7708819243411754253': review_weather,
  '7707689882457607437': review_clothes,
  '7707689345745964319': review_health,
  '7706952159123819790': review_work,
  '7707690110803791118': review_travel,
  '7712787551374806285': review_home,
  '7711422031270579469': review_family,
  '7709586203955203358': review_routine,
  '7712788641759743245': review_cafe,
  '7710616361348680973': review_places,
  '7706541632832703758': review_v_703758,
  '7706580068012805389': review_v_805389,
  '7707310543899512077': review_v_512077,
  '7707310851685944590': review_v_944590,
  '7708382288882584845': review_v_584845,
  '7708382580755713294': review_v_713294,
  '7708819850311027982': review_v_027982,
  '7709585730279918862': review_v_918862,
  '7710295472027487501': review_v_487501,
  '7710315227803405582': review_v_405582,
  '7711422188460510478': review_v_510478,
  '7712115956960562445': review_v_562445,
  '7712467516739620109': review_v_620109,
  '7713158033165143310': review_v_143310,
};

/** lesson.video -> review object */
export const reviewByClip = (clipId) => BY_CLIP[String(clipId || '')] || null;

/** unit -> its visual-review clip (the «مراجعة مرئية» button) */
const UNIT_REVIEWS = {
  greetings: review_greetings,
  politeness: review_politeness,
  articles: review_articles,
  numbers: review_numbers,
  verbs: review_verbs,
  adjectives: review_adjectives,
  prepositions: review_prepositions,
  plans: review_plans,
  time: review_time,
  questions: review_questions,
  animals: review_animals,
  directions: review_directions,
  weather: review_weather,
  clothes: review_clothes,
  health: review_health,
  work: review_work,
  travel: review_travel,
  home: review_home,
  family: review_family,
  routine: review_routine,
  cafe: review_cafe,
  places: review_places,
};

/** unit:lesson -> review object (regular lessons) */
export const reviewFor = (unitId, lessonIndex) => {
  const bare = String(unitId || '').replace(/^plan_/, '');
  const idx = Number(lessonIndex);
  if (!bare || !Number.isFinite(idx)) return null;
  return UNIT_REVIEWS[bare] || null;
};

export default BY_CLIP;
