export type ThemeId='system'|'light'|'dark'|'christmas';
export type Palette={
 dark:boolean;bg:string;surface:string;stub:string;ink:string;muted:string;line:string;
 gold:string;active:string;input:string;green:string;glow:string;
 onAccent:string;primaryGradient:readonly [string,string];onPrimary:string;couponAccent:string;
 headerGradient:readonly [string,string,string,string,string,string];
 season?:{greeting:string;ornaments:readonly [string,string,string]};
};
export const themeCore:{
 options:readonly {id:ThemeId;label:string;description:string}[];
 cleanTheme:(value:unknown)=>ThemeId;
 resolveTheme:(value:unknown,system?:string|null)=>Palette;
 themeLabel:(value:unknown)=>string;
}=require('./theme-core');
