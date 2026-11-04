import {relayIdentity} from './seed.js';
// Fictional identity is shared by the game, passport and poster. Old records are resolved without rewriting them.
export function lifeContext(book,life,locale){
 const stored=life.profiles?.[locale];if(stored)return structuredClone(stored);
 const base=book.countries[life.country];if(!base)throw Error('Unknown fictional cast');const context=structuredClone(base);
 if(life.relay){if(['4','5'].includes(life.seed[0])?relayIdentity(life.relay).personRole===1:life.relay.kind!=='stranger'){const first=context.name;context.name=context.friend;context.friend=first;}context.object=book.countries[life.relay.fromCountry]?.object||context.object;}
 return context;
}
export function rememberIdentity(book,life,locale){life.profiles??={};life.profiles[locale]??=lifeContext(book,life,locale);return lifeContext(book,life,locale);}
export function collectedEndingId(life){return life.ending.rare?life.country+':'+life.wish+':echo':life.ending.id;}

export function lifeYear(life){return 2026+relayIdentity(life.relay).generation*28;}
export function sourceName(book,life){const cast=book.countries[life.relay?.fromCountry];return cast?(life.relay.sourceRole===1?cast.friend:cast.name):'';}
