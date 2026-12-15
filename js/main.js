import { ident } from './ident.js?v=db43ff5d'
import { psst } from './psst.js?v=db43ff5d'
import { finale } from './finale.js?v=db43ff5d'
import { media } from './media.js?v=db43ff5d'
import { potion } from './potion.js?v=db43ff5d'
import { office } from './office.js?v=db43ff5d'
import { library } from './library.js?v=db43ff5d'
import { stories } from './stories.js?v=db43ff5d'
import { forge } from './forge.js?v=db43ff5d'
import { kadda } from './kadda.js?v=db43ff5d'

// each part stands alone, so a fault in one leaves the others working
for (const part of [ident, psst, finale, media, potion, office, library, stories, forge, kadda]) {
  try {
    Promise.resolve(part()).catch(e => console.error(part.name, e))
  } catch (e) {
    console.error(part.name, e)
  }
}
