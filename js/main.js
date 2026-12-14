import { ident } from './ident.js?v=022cbd79'
import { psst } from './psst.js?v=022cbd79'
import { finale } from './finale.js?v=022cbd79'
import { media } from './media.js?v=022cbd79'
import { potion } from './potion.js?v=022cbd79'
import { office } from './office.js?v=022cbd79'
import { library } from './library.js?v=022cbd79'
import { stories } from './stories.js?v=022cbd79'
import { forge } from './forge.js?v=022cbd79'
import { kadda } from './kadda.js?v=022cbd79'

// each part stands alone, so a fault in one leaves the others working
for (const part of [ident, psst, finale, media, potion, office, library, stories, forge, kadda]) {
  try {
    Promise.resolve(part()).catch(e => console.error(part.name, e))
  } catch (e) {
    console.error(part.name, e)
  }
}
