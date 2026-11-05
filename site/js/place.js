// Presentation names only. Birth weights, stored identities and seeds are unchanged.
export function cityName(country,locale,fallback=''){return country?.city?.name_i18n?.[locale.toLowerCase()]||country?.city?.name_i18n?.en||fallback;}
export function pluralCount(copy,key,count,locale){const forms=copy.countForms[key],category=new Intl.PluralRules(locale).select(count);return new Intl.NumberFormat(locale).format(count)+' '+(forms[category]||forms.other);}
