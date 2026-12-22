import art from '../assets/habits/art.svg'
import cleaning from '../assets/habits/cleaning.svg'
import cycling from '../assets/habits/cycling.svg'
import habitDefault from '../assets/habits/default.svg'
import food from '../assets/habits/food.svg'
import gym from '../assets/habits/gym.svg'
import journal from '../assets/habits/journal.svg'
import meditation from '../assets/habits/meditation.svg'
import habitMusic from '../assets/habits/music.svg'
import reading from '../assets/habits/reading.svg'
import running from '../assets/habits/running.svg'
import sleep from '../assets/habits/sleep.svg'
import speaking from '../assets/habits/speaking.svg'
import stretch from '../assets/habits/stretch.svg'
import water from '../assets/habits/water.svg'
import work from '../assets/habits/work.svg'
import battle from '../assets/rewards/battle.svg'
import coffee from '../assets/rewards/coffee.svg'
import rewardDefault from '../assets/rewards/default.svg'
import factory from '../assets/rewards/factory.svg'
import games from '../assets/rewards/games.svg'
import movie from '../assets/rewards/movie.svg'
import rewardMusic from '../assets/rewards/music.svg'
import phone from '../assets/rewards/phone.svg'
import pizza from '../assets/rewards/pizza.svg'
import shopping from '../assets/rewards/shopping.svg'
import show from '../assets/rewards/show.svg'
import ticket from '../assets/rewards/ticket.svg'
import treat from '../assets/rewards/treat.svg'

// A habit's or reward's picture and colors, picked in Settings. The ids are
// stored in the database, so never rename or remove one. An unknown or missing
// id shows the default.

export type Cover = { id: string | null; label: string; image: string; tile: string }
export type HabitCover = Cover & { bar: string }

export const HABIT_DEFAULT: HabitCover = {
  id: null,
  label: 'Target',
  image: habitDefault,
  tile: 'bg-sky',
  bar: 'bg-bar-blue',
}

export const HABIT_COVERS: HabitCover[] = [
  { id: 'meditation', label: 'Meditation', image: meditation, tile: 'bg-lilac', bar: 'bg-bar-purple' },
  { id: 'speaking', label: 'Speaking', image: speaking, tile: 'bg-sky', bar: 'bg-bar-blue' },
  { id: 'gym', label: 'Gym', image: gym, tile: 'bg-rose', bar: 'bg-bar-pink' },
  { id: 'work', label: 'Work', image: work, tile: 'bg-peach', bar: 'bg-bar-orange' },
  { id: 'stretch', label: 'Stretch', image: stretch, tile: 'bg-mint', bar: 'bg-bar-green' },
  { id: 'reading', label: 'Reading', image: reading, tile: 'bg-sky', bar: 'bg-bar-blue' },
  { id: 'running', label: 'Running', image: running, tile: 'bg-rose', bar: 'bg-bar-pink' },
  { id: 'water', label: 'Water', image: water, tile: 'bg-sky', bar: 'bg-bar-blue' },
  { id: 'sleep', label: 'Sleep', image: sleep, tile: 'bg-lilac', bar: 'bg-bar-purple' },
  { id: 'journal', label: 'Journal', image: journal, tile: 'bg-peach', bar: 'bg-bar-orange' },
  { id: 'food', label: 'Healthy food', image: food, tile: 'bg-mint', bar: 'bg-bar-green' },
  { id: 'music', label: 'Music', image: habitMusic, tile: 'bg-rose', bar: 'bg-bar-pink' },
  { id: 'art', label: 'Art', image: art, tile: 'bg-lilac', bar: 'bg-bar-purple' },
  { id: 'cleaning', label: 'Cleaning', image: cleaning, tile: 'bg-mint', bar: 'bg-bar-green' },
  { id: 'cycling', label: 'Cycling', image: cycling, tile: 'bg-peach', bar: 'bg-bar-orange' },
]

export const REWARD_DEFAULT: Cover = {
  id: null,
  label: 'Gift',
  image: rewardDefault,
  tile: 'bg-mint',
}

export const REWARD_COVERS: Cover[] = [
  { id: 'battle', label: 'Battle', image: battle, tile: 'bg-sky' },
  { id: 'show', label: 'TV show', image: show, tile: 'bg-rose' },
  { id: 'factory', label: 'Factory', image: factory, tile: 'bg-peach' },
  { id: 'games', label: 'Games', image: games, tile: 'bg-lilac' },
  { id: 'coffee', label: 'Coffee', image: coffee, tile: 'bg-peach' },
  { id: 'treat', label: 'Treat', image: treat, tile: 'bg-rose' },
  { id: 'pizza', label: 'Pizza', image: pizza, tile: 'bg-peach' },
  { id: 'music', label: 'Music', image: rewardMusic, tile: 'bg-sky' },
  { id: 'phone', label: 'Phone', image: phone, tile: 'bg-mint' },
  { id: 'movie', label: 'Movie', image: movie, tile: 'bg-rose' },
  { id: 'shopping', label: 'Shopping', image: shopping, tile: 'bg-lilac' },
  { id: 'ticket', label: 'Outing', image: ticket, tile: 'bg-mint' },
]

export const habitCover = (id: string | null) =>
  HABIT_COVERS.find((cover) => cover.id === id) ?? HABIT_DEFAULT

export const rewardCover = (id: string | null) =>
  REWARD_COVERS.find((cover) => cover.id === id) ?? REWARD_DEFAULT
