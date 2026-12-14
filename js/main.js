import { ident } from './ident.js?v=be34e8fa'
import { media } from './media.js?v=be34e8fa'
import { potion } from './potion.js?v=be34e8fa'
import { office } from './office.js?v=be34e8fa'
import { library } from './library.js?v=be34e8fa'
import { stories } from './stories.js?v=be34e8fa'
import { forge } from './forge.js?v=be34e8fa'
import { kadda } from './kadda.js?v=be34e8fa'

// each part stands alone, so a fault in one leaves the others working
for (const part of [ident, media, potion, office, library, stories, forge, kadda]) {
  try {
    Promise.resolve(part()).catch(e => console.error(part.name, e))
  } catch (e) {
    console.error(part.name, e)
  }
}
