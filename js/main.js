import { ident } from './ident.js'
import { media } from './media.js'
import { potion } from './potion.js'
import { office } from './office.js'
import { library } from './library.js'
import { stories } from './stories.js'
import { forge } from './forge.js'
import { kadda } from './kadda.js'

// each part stands alone, so a fault in one leaves the others working
for (const part of [ident, media, potion, office, library, stories, forge, kadda]) {
  try {
    Promise.resolve(part()).catch(e => console.error(part.name, e))
  } catch (e) {
    console.error(part.name, e)
  }
}
