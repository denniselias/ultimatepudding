import { ident } from './ident.js?v=7f3ac057'
import { media } from './media.js?v=7f3ac057'
import { potion } from './potion.js?v=7f3ac057'
import { office } from './office.js?v=7f3ac057'
import { library } from './library.js?v=7f3ac057'
import { stories } from './stories.js?v=7f3ac057'
import { forge } from './forge.js?v=7f3ac057'
import { kadda } from './kadda.js?v=7f3ac057'

// each part stands alone, so a fault in one leaves the others working
for (const part of [ident, media, potion, office, library, stories, forge, kadda]) {
  try {
    Promise.resolve(part()).catch(e => console.error(part.name, e))
  } catch (e) {
    console.error(part.name, e)
  }
}
