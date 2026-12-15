import { ident } from './ident.js?v=c193972d'
import { psst } from './psst.js?v=c193972d'
import { finale } from './finale.js?v=c193972d'
import { media } from './media.js?v=c193972d'
import { potion } from './potion.js?v=c193972d'
import { office } from './office.js?v=c193972d'
import { library } from './library.js?v=c193972d'
import { stories } from './stories.js?v=c193972d'
import { forge } from './forge.js?v=c193972d'
import { kadda } from './kadda.js?v=c193972d'

// each part stands alone, so a fault in one leaves the others working
for (const part of [ident, psst, finale, media, potion, office, library, stories, forge, kadda]) {
  try {
    Promise.resolve(part()).catch(e => console.error(part.name, e))
  } catch (e) {
    console.error(part.name, e)
  }
}
