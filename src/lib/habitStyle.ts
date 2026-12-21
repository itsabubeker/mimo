import fallback from '../assets/habit.svg'
import gym from '../assets/gym.svg'
import meditation from '../assets/meditation.svg'
import speaking from '../assets/speaking.svg'
import stretch from '../assets/stretch.svg'
import work from '../assets/work.svg'

// Picked from the habit's name. The first match wins.
const STYLES = [
  { match: /meditat/i, image: meditation, tile: 'bg-lilac', bar: 'bg-bar-purple' },
  { match: /speak|english|language/i, image: speaking, tile: 'bg-sky', bar: 'bg-bar-blue' },
  { match: /gym|workout|lift/i, image: gym, tile: 'bg-rose', bar: 'bg-bar-pink' },
  { match: /work|study/i, image: work, tile: 'bg-peach', bar: 'bg-bar-orange' },
  { match: /stretch|yoga/i, image: stretch, tile: 'bg-mint', bar: 'bg-bar-green' },
]
const FALLBACK = { image: fallback, tile: 'bg-sky', bar: 'bg-bar-blue' }

export function habitStyle(name: string) {
  return STYLES.find((style) => style.match.test(name)) ?? FALLBACK
}
