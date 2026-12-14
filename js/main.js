import { ident } from './ident.js?v=6fdb465a'
import { media } from './media.js?v=6fdb465a'
import { potion } from './potion.js?v=6fdb465a'
import { office } from './office.js?v=6fdb465a'
import { library } from './library.js?v=6fdb465a'
import { stories } from './stories.js?v=6fdb465a'
import { forge } from './forge.js?v=6fdb465a'
import { kadda } from './kadda.js?v=6fdb465a'

// each part stands alone, so a fault in one leaves the others working
for (const part of [ident, media, potion, office, library, stories, forge, kadda]) {
  try {
    Promise.resolve(part()).catch(e => console.error(part.name, e))
  } catch (e) {
    console.error(part.name, e)
  }
}
