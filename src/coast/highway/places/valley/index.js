import {build as bridge} from './leversund.js'
import {build as approach} from './leversund-detail.js'
import {build as farm} from './nordgulen.js'
import {build as stop} from './nordgulen-detail.js'
import {build as school} from './austgulen.js'
import {build as mail} from './austgulen-detail.js'
import {build as lake} from './lake.js'
import {build as shore} from './kringla.js'
import {build as meadow} from './kringla-detail.js'

const scenes={
 Leversund:[bridge,approach],
 Nordgulen:[farm,stop],
 Austgulen:[school,mail],
 Kringla:[lake,shore,meadow],
}

export function build(site){
 for(const detail of scenes[site.name]??[])detail(site)
}
