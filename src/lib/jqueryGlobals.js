import jQuery from 'jquery'
import momentImport from 'moment'

const $ = jQuery?.default ?? jQuery
const moment = typeof momentImport === 'function' ? momentImport : momentImport.default

if (typeof window !== 'undefined') {
  window.jQuery = window.$ = $
  window.moment = moment
}

export { $, moment }
