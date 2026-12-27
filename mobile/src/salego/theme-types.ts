export type ThemeId='system'|'light'|'dark'|'christmas'|'new-year'|'dia-del-nino';
export type Palette={
 dark:boolean;bg:string;surface:string;stub:string;ink:string;muted:string;line:string;
 gold:string;active:string;input:string;green:string;glow:string;
 onAccent:string;primaryGradient:readonly [string,string];onPrimary:string;couponAccent:string;
 headerGradient:readonly [string,string,string,string,string,string];
 logo:{foreground:string;ribbon:string};
 crayon?:readonly string[];
 season?:{greeting:string;motif:'ornaments'|'sparkles'|'crayons';colors:readonly [string,string,string]};
};
export const themeCore:{
 options:readonly {id:ThemeId;label:string;description:string}[];
 cleanTheme:(value:unknown)=>ThemeId;
 resolveTheme:(value:unknown,system?:string|null)=>Palette;
 themeLabel:(value:unknown)=>string;
 logoSvg:(brand:{light:string;dark:string},p:Palette)=>string;
}=require('./theme-core');
