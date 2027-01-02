export type ThemeId='system'|'light'|'dark'|'christmas'|'new-year'|'san-valentin'|'vuelta-a-clases'|'pascua'|'dia-de-la-madre'|'dia-del-padre'|'invierno'|'dia-del-nino'|'fiestas-patrias'|'halloween'|'retro';
export type CraftKind='crayon'|'paper'|'picado'|'notebook'|'watercolor'|'stitch'|'blueprint'|'knit'|'spooky'|'pixel';
export type Craft={kind:CraftKind;inks:readonly string[];edge:string;edges?:readonly string[];letters:readonly string[];words?:boolean;fonts:string;texture?:string;page:string;look:'valentine'|'school'|'easter'|'mother'|'father'|'winter'|'kids'|'patrias'|'halloween'|'retro';smile?:string};
export type ThemeOption={id:ThemeId;label:string;description:string;month?:string};
export type Palette={
 dark:boolean;bg:string;surface:string;stub:string;ink:string;muted:string;line:string;
 gold:string;active:string;input:string;green:string;glow:string;
 onAccent:string;primaryGradient:readonly [string,string];onPrimary:string;couponAccent:string;
 headerGradient:readonly [string,string,string,string,string,string];
 logo:{foreground:string;ribbon:string};
 scene?:string;
 craft?:Craft;
 season?:{greeting:string;motif:'ornaments'|'sparkles'|'crafts';colors:readonly [string,string,string]};
};
export const themeCore:{
 options:readonly ThemeOption[];
 groups:()=>{base:ThemeOption[];year:ThemeOption[]};
 cleanTheme:(value:unknown)=>ThemeId;
 resolveTheme:(value:unknown,system?:string|null)=>Palette;
 themeLabel:(value:unknown)=>string;
 logoSvg:(brand:{light:string;dark:string},p:Palette)=>string;
}=require('./theme-core');
