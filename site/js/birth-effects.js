// Presentation-only shuffle bag. Never consumes the life engine's random stream.
export const BIRTH_EFFECTS=Object.freeze(['stars','cards','moments']);
let memory=null;
export function chooseBirthEffect(storage,lifeId,random=Math.random){
 let saved=memory;try{saved=JSON.parse(storage?.getItem('cisheng:birth-effects-v1')||'null')||saved;}catch{}
 const valid=saved&&BIRTH_EFFECTS.includes(saved.last)&&Array.isArray(saved.bag)&&saved.bag.length<=2&&new Set(saved.bag).size===saved.bag.length&&saved.bag.every(x=>BIRTH_EFFECTS.includes(x)&&x!==saved.last);
 if(valid&&saved.lifeId===lifeId)return saved.last;
 let bag=valid?[...saved.bag]:[],last=valid?saved.last:null;
 if(!bag.length){bag=[...BIRTH_EFFECTS];for(let i=bag.length-1;i>0;i--){const j=Math.min(i,Math.max(0,Math.floor(random()*(i+1))));[bag[i],bag[j]]=[bag[j],bag[i]];}if(bag[0]===last)[bag[0],bag[1]]=[bag[1],bag[0]];}
 const effect=bag.shift();memory={last:effect,bag,lifeId};try{storage?.setItem('cisheng:birth-effects-v1',JSON.stringify(memory));}catch{}return effect;
}
