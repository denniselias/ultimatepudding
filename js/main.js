import { ident } from './ident.js?v=17ba4daa'
import { psst } from './psst.js?v=17ba4daa'
import { finale } from './finale.js?v=17ba4daa'
import { media } from './media.js?v=17ba4daa'
import { potion } from './potion.js?v=17ba4daa'
import { office } from './office.js?v=17ba4daa'
import { library } from './library.js?v=17ba4daa'
import { stories } from './stories.js?v=17ba4daa'
import { forge } from './forge.js?v=17ba4daa'
import { kadda } from './kadda.js?v=17ba4daa'

// each part stands alone, so a fault in one leaves the others working
for (const part of [ident, psst, finale, media, potion, office, library, stories, forge, kadda]) {
  try {
    Promise.resolve(part()).catch(e => console.error(part.name, e))
  } catch (e) {
    console.error(part.name, e)
  }
}
