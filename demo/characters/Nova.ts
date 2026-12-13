import { createAdult } from '../../src/adult.js'
import helmet from '../art/nova/helmet.svg?raw'
import helmetSide from '../art/nova/helmet-side.svg?raw'
import suit from '../art/nova/suit.svg?raw'
import glove from '../art/nova/glove.svg?raw'

export default createAdult({
    outfit: 'hoodie',
    top: '#fff1cc',
    shoes: '#ed614c',
    pants: '#227980',
    parts: { head: helmet, hair: '', torso: suit, leftHand: glove, rightHand: glove },
    sideParts: { head: helmetSide },
})
