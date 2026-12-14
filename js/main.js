import { ident } from './ident.js?v=f5fb6083'
import { psst } from './psst.js?v=f5fb6083'
import { media } from './media.js?v=f5fb6083'
import { potion } from './potion.js?v=f5fb6083'
import { office } from './office.js?v=f5fb6083'
import { library } from './library.js?v=f5fb6083'
import { stories } from './stories.js?v=f5fb6083'
import { forge } from './forge.js?v=f5fb6083'
import { kadda } from './kadda.js?v=f5fb6083'

// each part stands alone, so a fault in one leaves the others working
for (const part of [ident, psst, media, potion, office, library, stories, forge, kadda]) {
  try {
    Promise.resolve(part()).catch(e => console.error(part.name, e))
  } catch (e) {
    console.error(part.name, e)
  }
}
