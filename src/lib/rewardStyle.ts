import fallback from '../assets/reward.svg'
import battle from '../assets/reward-battle.svg'
import factory from '../assets/reward-factory.svg'
import show from '../assets/reward-show.svg'

// Picked from the reward's name. The first match wins.
const STYLES = [
  { match: /clash|match|battle/i, image: battle, tile: 'bg-sky' },
  { match: /anime|episode|movie|show/i, image: show, tile: 'bg-rose' },
  { match: /factorio|build/i, image: factory, tile: 'bg-peach' },
]
const FALLBACK = { image: fallback, tile: 'bg-mint' }

export function rewardStyle(name: string) {
  return STYLES.find((style) => style.match.test(name)) ?? FALLBACK
}
